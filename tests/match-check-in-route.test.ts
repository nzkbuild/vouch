import assert from "node:assert/strict";
import test from "node:test";

import { createMatchCheckInHandler } from "../app/api/matches/[id]/check-in/route";

type CheckInMockOptions = {
  userId?: string | null;
  matchStatus?: string;
  teamAId?: string | null;
  teamBId?: string | null;
  isManager?: boolean;
  canManageTournament?: boolean;
  isAdmin?: boolean;
};

type ApiErrorPayload = {
  success: false;
  error: {
    code: string;
    message: string;
  };
};

function createCheckInSupabaseMock({
  userId = "00000000-0000-0000-0000-000000000001",
  matchStatus = "scheduled",
  teamAId = "11111111-1111-4111-8111-111111111111",
  teamBId = "22222222-2222-4222-8222-222222222222",
  isManager = true,
  canManageTournament = false,
  isAdmin = false,
}: CheckInMockOptions = {}) {
  let matchesCallCount = 0;

  const client = {
    auth: {
      getUser: async () => ({
        data: {
          user: userId ? { id: userId } : null,
        },
      }),
    },
    rpc: async () => ({
      data: isManager,
      error: null,
    }),
    from: (table: string) => {
      if (table === "matches") {
        matchesCallCount += 1;
        if (matchesCallCount === 1) {
          return {
            select() {
              return this;
            },
            eq() {
              return this;
            },
            maybeSingle: async () => ({
              data: {
                id: "match-1",
                tournament_id: "tournament-1",
                status: matchStatus,
                team_a_id: teamAId,
                team_b_id: teamBId,
                started_at: null,
              },
              error: null,
            }),
          };
        }

        return {
          update() {
            return this;
          },
          eq() {
            return this;
          },
          select() {
            return this;
          },
          maybeSingle: async () => ({
            data: {
              id: "match-1",
              tournament_id: "tournament-1",
              status: "in_progress",
              team_a_id: teamAId,
              team_b_id: teamBId,
              started_at: "2026-02-07T12:00:00.000Z",
              reported_by_user_id: userId,
            },
            error: null,
          }),
        };
      }

      if (table === "tournaments") {
        return {
          select() {
            return this;
          },
          eq() {
            return this;
          },
          or() {
            return this;
          },
          maybeSingle: async () => ({
            data: canManageTournament ? { id: "tournament-1" } : null,
            error: null,
          }),
        };
      }

      if (table === "user_roles") {
        return {
          select() {
            return this;
          },
          eq() {
            return this;
          },
          maybeSingle: async () => ({
            data: isAdmin ? { role: "admin" } : { role: "player" },
            error: null,
          }),
        };
      }

      throw new Error(`Unexpected table mock: ${table}`);
    },
  };

  return client;
}

function makeRequest(teamId = "11111111-1111-4111-8111-111111111111") {
  return new Request("http://localhost/api/matches/match-1/check-in", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      teamId,
    }),
  });
}

test("check-in route returns 401 when unauthenticated", async () => {
  const client = createCheckInSupabaseMock({ userId: null });
  const handler = createMatchCheckInHandler({
    createServerSupabaseClientImpl: async () => client as never,
  });

  const response = await handler(makeRequest(), {
    params: Promise.resolve({ id: "match-1" }),
  });
  const payload = (await response.json()) as ApiErrorPayload;

  assert.equal(response.status, 401);
  assert.equal(payload.error.code, "UNAUTHORIZED");
});

test("check-in route blocks when team is not assigned to match", async () => {
  const client = createCheckInSupabaseMock();
  const handler = createMatchCheckInHandler({
    createServerSupabaseClientImpl: async () => client as never,
  });

  const response = await handler(makeRequest("33333333-3333-4333-8333-333333333333"), {
    params: Promise.resolve({ id: "match-1" }),
  });
  const payload = (await response.json()) as ApiErrorPayload;

  assert.equal(response.status, 403, JSON.stringify(payload));
  assert.equal(payload.error.code, "FORBIDDEN");
});

test("check-in route blocks non-manager/non-organizer access", async () => {
  const client = createCheckInSupabaseMock({
    isManager: false,
    canManageTournament: false,
    isAdmin: false,
  });
  const handler = createMatchCheckInHandler({
    createServerSupabaseClientImpl: async () => client as never,
  });

  const response = await handler(makeRequest(), {
    params: Promise.resolve({ id: "match-1" }),
  });
  const payload = (await response.json()) as ApiErrorPayload;

  assert.equal(response.status, 403, JSON.stringify(payload));
  assert.equal(payload.error.code, "FORBIDDEN");
});

test("check-in route transitions scheduled match to in_progress", async () => {
  const client = createCheckInSupabaseMock({
    isManager: true,
  });
  const handler = createMatchCheckInHandler({
    createServerSupabaseClientImpl: async () => client as never,
    now: () => new Date("2026-02-07T12:00:00.000Z"),
  });

  const response = await handler(makeRequest(), {
    params: Promise.resolve({ id: "match-1" }),
  });
  const payload = (await response.json()) as {
    success: true;
    data: {
      status: string;
      checked_in_team_id: string;
    };
  };

  assert.equal(response.status, 200, JSON.stringify(payload));
  assert.equal(payload.success, true);
  assert.equal(payload.data.status, "in_progress");
  assert.equal(payload.data.checked_in_team_id, "11111111-1111-4111-8111-111111111111");
});
