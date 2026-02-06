import assert from "node:assert/strict";
import test from "node:test";

import { createTournamentPublishHandler } from "../app/api/tournaments/[id]/publish/route";

type PublishMockOptions = {
  userId?: string | null;
  tournamentStatus?: string;
  tournamentStart?: string | null;
};

type ApiErrorPayload = {
  success: false;
  error: {
    code: string;
    message: string;
  };
};

function createPublishSupabaseMock({
  userId = "00000000-0000-0000-0000-000000000001",
  tournamentStatus = "draft",
  tournamentStart = "2026-02-10T12:00:00.000Z",
}: PublishMockOptions = {}) {
  let tournamentsCall = 0;
  let appliedPatch: Record<string, unknown> | null = null;

  const client = {
    auth: {
      getUser: async () => ({
        data: {
          user: userId ? { id: userId } : null,
        },
      }),
    },
    from: (table: string) => {
      assert.equal(table, "tournaments");
      tournamentsCall += 1;

      if (tournamentsCall === 1) {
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
            data: {
              id: "tournament-1",
              status: tournamentStatus,
              starts_at: tournamentStart,
              start_at: null,
              organizer_user_id: userId,
              organizer_id: userId,
            },
            error: null,
          }),
        };
      }

      return {
        update(patch: Record<string, unknown>) {
          appliedPatch = patch;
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
            id: "tournament-1",
            title: "Weekend Cup",
            slug: "weekend-cup",
            status: "registration_open",
            registration_opens_at: String(appliedPatch?.registration_opens_at ?? ""),
            registration_closes_at: String(appliedPatch?.registration_closes_at ?? ""),
          },
          error: null,
        }),
      };
    },
  };

  return {
    client,
    getAppliedPatch: () => appliedPatch,
  };
}

function makeRequest(body: Record<string, unknown>) {
  return new Request("http://localhost/api/tournaments/tournament-1/publish", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("publish route returns 401 when unauthenticated", async () => {
  const { client } = createPublishSupabaseMock({ userId: null });
  const handler = createTournamentPublishHandler({
    createServerSupabaseClientImpl: async () => client as never,
  });

  const response = await handler(makeRequest({}), {
    params: Promise.resolve({ id: "tournament-1" }),
  });
  const payload = (await response.json()) as ApiErrorPayload;

  assert.equal(response.status, 401);
  assert.equal(payload.error.code, "UNAUTHORIZED");
});

test("publish route blocks non-draft tournaments", async () => {
  const { client } = createPublishSupabaseMock({ tournamentStatus: "registration_open" });
  const handler = createTournamentPublishHandler({
    createServerSupabaseClientImpl: async () => client as never,
  });

  const response = await handler(makeRequest({}), {
    params: Promise.resolve({ id: "tournament-1" }),
  });
  const payload = (await response.json()) as ApiErrorPayload;

  assert.equal(response.status, 409);
  assert.equal(payload.error.code, "CONFLICT");
  assert.match(payload.error.message, /cannot be published/i);
});

test("publish route applies registration_open patch for draft tournament", async () => {
  const { client, getAppliedPatch } = createPublishSupabaseMock();
  const handler = createTournamentPublishHandler({
    createServerSupabaseClientImpl: async () => client as never,
    now: () => new Date("2026-02-06T12:00:00.000Z"),
  });

  const response = await handler(
    makeRequest({ registrationClosesAt: "2026-02-09T12:00:00.000Z" }),
    {
      params: Promise.resolve({ id: "tournament-1" }),
    },
  );
  const payload = (await response.json()) as {
    success: boolean;
    data: { status: string };
  };

  assert.equal(response.status, 200);
  assert.equal(payload.success, true);
  assert.equal(payload.data.status, "registration_open");
  assert.equal(getAppliedPatch()?.status, "registration_open");
});
