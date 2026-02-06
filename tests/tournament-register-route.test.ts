import assert from "node:assert/strict";
import test from "node:test";

import { createTournamentRegisterHandler } from "../app/api/tournaments/[id]/register/route";

type RegisterMockOptions = {
  userId?: string | null;
  tournamentStatus?: string;
  registrationOpensAt?: string | null;
  registrationClosesAt?: string | null;
  maxTeams?: number;
  currentRegistrations?: number;
  isManager?: boolean;
};

type ApiErrorPayload = {
  success: false;
  error: {
    code: string;
    message: string;
  };
};

function createRegisterSupabaseMock({
  userId = "00000000-0000-0000-0000-000000000001",
  tournamentStatus = "registration_open",
  registrationOpensAt = "2026-02-06T10:00:00.000Z",
  registrationClosesAt = "2026-02-08T10:00:00.000Z",
  maxTeams = 16,
  currentRegistrations = 0,
  isManager = true,
}: RegisterMockOptions = {}) {
  let registrationCall = 0;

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
      if (table === "tournaments") {
        return {
          select() {
            return this;
          },
          eq() {
            return this;
          },
          maybeSingle: async () => ({
            data: {
              id: "tournament-1",
              status: tournamentStatus,
              registration_opens_at: registrationOpensAt,
              registration_closes_at: registrationClosesAt,
              max_teams: maxTeams,
              slots_total: maxTeams,
            },
            error: null,
          }),
        };
      }

      if (table === "tournament_registrations") {
        registrationCall += 1;
        if (registrationCall === 1) {
          return {
            select() {
              return this;
            },
            eq() {
              return this;
            },
            in: async () => ({
              count: currentRegistrations,
              error: null,
            }),
          };
        }

        return {
          insert() {
            return this;
          },
          select() {
            return this;
          },
          single: async () => ({
            data: {
              id: "registration-1",
              tournament_id: "tournament-1",
              team_id: "11111111-1111-4111-8111-111111111111",
              status: "pending",
              created_at: "2026-02-06T12:00:00.000Z",
            },
            error: null,
          }),
        };
      }

      throw new Error(`Unexpected table mock: ${table}`);
    },
  };

  return client;
}

function makeRequest() {
  return new Request("http://localhost/api/tournaments/tournament-1/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      teamId: "11111111-1111-4111-8111-111111111111",
    }),
  });
}

test("register route returns 401 when unauthenticated", async () => {
  const client = createRegisterSupabaseMock({ userId: null });
  const handler = createTournamentRegisterHandler({
    createServerSupabaseClientImpl: async () => client as never,
  });

  const response = await handler(makeRequest(), {
    params: Promise.resolve({ id: "tournament-1" }),
  });
  const payload = (await response.json()) as ApiErrorPayload;

  assert.equal(response.status, 401);
  assert.equal(payload.error.code, "UNAUTHORIZED");
});

test("register route blocks registration when tournament status is not open", async () => {
  const client = createRegisterSupabaseMock({ tournamentStatus: "draft" });
  const handler = createTournamentRegisterHandler({
    createServerSupabaseClientImpl: async () => client as never,
  });

  const response = await handler(makeRequest(), {
    params: Promise.resolve({ id: "tournament-1" }),
  });
  const payload = (await response.json()) as ApiErrorPayload;

  assert.equal(response.status, 409, JSON.stringify(payload));
  assert.equal(payload.error.code, "CONFLICT");
  assert.match(payload.error.message, /registration is not open/i);
});

test("register route blocks when tournament capacity is reached", async () => {
  const client = createRegisterSupabaseMock({
    maxTeams: 16,
    currentRegistrations: 16,
  });
  const handler = createTournamentRegisterHandler({
    createServerSupabaseClientImpl: async () => client as never,
    now: () => new Date("2026-02-06T12:00:00.000Z"),
  });

  const response = await handler(makeRequest(), {
    params: Promise.resolve({ id: "tournament-1" }),
  });
  const payload = (await response.json()) as ApiErrorPayload;

  assert.equal(response.status, 409, JSON.stringify(payload));
  assert.equal(payload.error.code, "CONFLICT");
  assert.match(payload.error.message, /cap reached/i);
});
