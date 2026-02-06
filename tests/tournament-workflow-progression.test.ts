import assert from "node:assert/strict";
import test from "node:test";

import { createTournamentPublishHandler } from "../app/api/tournaments/[id]/publish/route";
import { createTournamentRegisterHandler } from "../app/api/tournaments/[id]/register/route";

type TournamentState = {
  id: string;
  status: string;
  starts_at: string;
  start_at: string | null;
  registration_opens_at: string | null;
  registration_closes_at: string | null;
  max_teams: number;
  slots_total: number;
};

function createWorkflowSupabaseMock() {
  const userId = "00000000-0000-0000-0000-000000000001";
  const tournament: TournamentState = {
    id: "tournament-1",
    status: "draft",
    starts_at: "2026-02-10T12:00:00.000Z",
    start_at: null,
    registration_opens_at: null,
    registration_closes_at: null,
    max_teams: 16,
    slots_total: 16,
  };

  const registrations: Array<{ id: string; tournament_id: string; team_id: string; status: string; created_at: string }> = [];

  const client = {
    auth: {
      getUser: async () => ({
        data: {
          user: { id: userId },
        },
      }),
    },
    rpc: async (fn: string) => {
      if (fn === "is_team_manager") {
        return { data: true, error: null };
      }
      return { data: null, error: { message: `Unsupported rpc: ${fn}` } };
    },
    from: (table: string) => {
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
            data: { ...tournament, organizer_user_id: userId, organizer_id: userId },
            error: null,
          }),
          update(patch: Partial<TournamentState> & { status?: string }) {
            if (patch.status) tournament.status = patch.status;
            if (typeof patch.registration_opens_at === "string") {
              tournament.registration_opens_at = patch.registration_opens_at;
            }
            if (typeof patch.registration_closes_at === "string") {
              tournament.registration_closes_at = patch.registration_closes_at;
            }
            return this;
          },
        };
      }

      if (table === "tournament_registrations") {
        return {
          select(_columns?: string, options?: { count?: "exact"; head?: boolean }) {
            if (options?.head) {
              return this;
            }
            return this;
          },
          eq() {
            return this;
          },
          in: async () => ({
            count: registrations.length,
            error: null,
          }),
          insert(payload: { tournament_id: string; team_id: string; status: string }) {
            const id = `registration-${registrations.length + 1}`;
            registrations.push({
              id,
              tournament_id: payload.tournament_id,
              team_id: payload.team_id,
              status: payload.status,
              created_at: "2026-02-06T12:00:00.000Z",
            });
            return this;
          },
          single: async () => ({
            data: registrations[registrations.length - 1],
            error: null,
          }),
        };
      }

      if (table === "product_funnel_events") {
        return {
          insert: async () => ({ error: null }),
        };
      }

      throw new Error(`Unsupported table in workflow mock: ${table}`);
    },
  };

  return {
    client,
    tournament,
    registrations,
  };
}

function makePublishRequest() {
  return new Request("http://localhost/api/tournaments/tournament-1/publish", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
}

function makeRegisterRequest() {
  return new Request("http://localhost/api/tournaments/tournament-1/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      teamId: "11111111-1111-4111-8111-111111111111",
    }),
  });
}

test("workflow progression: organizer publishes, then player registers successfully", async () => {
  const { client, tournament, registrations } = createWorkflowSupabaseMock();

  const publish = createTournamentPublishHandler({
    createServerSupabaseClientImpl: async () => client as never,
    now: () => new Date("2026-02-06T12:00:00.000Z"),
  });

  const publishResponse = await publish(makePublishRequest(), {
    params: Promise.resolve({ id: "tournament-1" }),
  });
  const publishPayload = (await publishResponse.json()) as {
    success: true;
    data: { status: string };
  };

  assert.equal(publishResponse.status, 200);
  assert.equal(publishPayload.data.status, "registration_open");
  assert.equal(tournament.status, "registration_open");

  const register = createTournamentRegisterHandler({
    createServerSupabaseClientImpl: async () => client as never,
    now: () => new Date("2026-02-06T12:30:00.000Z"),
  });

  const registerResponse = await register(makeRegisterRequest(), {
    params: Promise.resolve({ id: "tournament-1" }),
  });
  const registerPayload = (await registerResponse.json()) as {
    success: true;
    data: { tournament_id: string; status: string };
  };

  assert.equal(registerResponse.status, 201);
  assert.equal(registerPayload.success, true);
  assert.equal(registerPayload.data.tournament_id, "tournament-1");
  assert.equal(registerPayload.data.status, "pending");
  assert.equal(registrations.length, 1);
});
