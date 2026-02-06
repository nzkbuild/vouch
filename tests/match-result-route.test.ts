import assert from "node:assert/strict";
import test from "node:test";

import { createMatchResultHandler } from "../app/api/matches/[id]/result/route";

type ResultMockOptions = {
  userId?: string | null;
  matchStatus?: string;
  teamAId?: string | null;
  teamBId?: string | null;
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

function createResultSupabaseMock({
  userId = "00000000-0000-0000-0000-000000000001",
  matchStatus = "in_progress",
  teamAId = "11111111-1111-4111-8111-111111111111",
  teamBId = "22222222-2222-4222-8222-222222222222",
  canManageTournament = true,
  isAdmin = false,
}: ResultMockOptions = {}) {
  let matchesCallCount = 0;

  const client = {
    auth: {
      getUser: async () => ({
        data: {
          user: userId ? { id: userId } : null,
        },
      }),
    },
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
                started_at: "2026-02-07T12:00:00.000Z",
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
              status: "completed",
              winner_team_id: teamAId,
              score_json: { teamA: 2, teamB: 1 },
              started_at: "2026-02-07T12:00:00.000Z",
              ended_at: "2026-02-07T12:15:00.000Z",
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

function makeRequest(winnerTeamId = "11111111-1111-4111-8111-111111111111") {
  return new Request("http://localhost/api/matches/match-1/result", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      winnerTeamId,
      score: {
        teamA: 2,
        teamB: 1,
      },
    }),
  });
}

test("result route returns 401 when unauthenticated", async () => {
  const client = createResultSupabaseMock({ userId: null });
  const handler = createMatchResultHandler({
    createServerSupabaseClientImpl: async () => client as never,
  });

  const response = await handler(makeRequest(), {
    params: Promise.resolve({ id: "match-1" }),
  });
  const payload = (await response.json()) as ApiErrorPayload;

  assert.equal(response.status, 401);
  assert.equal(payload.error.code, "UNAUTHORIZED");
});

test("result route blocks updates when match is already completed", async () => {
  const client = createResultSupabaseMock({ matchStatus: "completed" });
  const handler = createMatchResultHandler({
    createServerSupabaseClientImpl: async () => client as never,
  });

  const response = await handler(makeRequest(), {
    params: Promise.resolve({ id: "match-1" }),
  });
  const payload = (await response.json()) as ApiErrorPayload;

  assert.equal(response.status, 409, JSON.stringify(payload));
  assert.equal(payload.error.code, "CONFLICT");
});

test("result route blocks winner team that is not in the match", async () => {
  const client = createResultSupabaseMock();
  const handler = createMatchResultHandler({
    createServerSupabaseClientImpl: async () => client as never,
  });

  const response = await handler(makeRequest("33333333-3333-4333-8333-333333333333"), {
    params: Promise.resolve({ id: "match-1" }),
  });
  const payload = (await response.json()) as ApiErrorPayload;

  assert.equal(response.status, 400, JSON.stringify(payload));
  assert.equal(payload.error.code, "BAD_REQUEST");
});

test("result route blocks user without organizer/admin permissions", async () => {
  const client = createResultSupabaseMock({
    canManageTournament: false,
    isAdmin: false,
  });
  const handler = createMatchResultHandler({
    createServerSupabaseClientImpl: async () => client as never,
  });

  const response = await handler(makeRequest(), {
    params: Promise.resolve({ id: "match-1" }),
  });
  const payload = (await response.json()) as ApiErrorPayload;

  assert.equal(response.status, 403, JSON.stringify(payload));
  assert.equal(payload.error.code, "FORBIDDEN");
});

test("result route marks match completed with winner and score", async () => {
  const client = createResultSupabaseMock({
    canManageTournament: true,
  });
  const handler = createMatchResultHandler({
    createServerSupabaseClientImpl: async () => client as never,
    now: () => new Date("2026-02-07T12:15:00.000Z"),
  });

  const response = await handler(makeRequest(), {
    params: Promise.resolve({ id: "match-1" }),
  });
  const payload = (await response.json()) as {
    success: true;
    data: {
      status: string;
      winner_team_id: string;
    };
  };

  assert.equal(response.status, 200, JSON.stringify(payload));
  assert.equal(payload.success, true);
  assert.equal(payload.data.status, "completed");
  assert.equal(payload.data.winner_team_id, "11111111-1111-4111-8111-111111111111");
});
