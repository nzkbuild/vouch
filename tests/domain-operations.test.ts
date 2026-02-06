import assert from "node:assert/strict";
import test from "node:test";

import {
  buildTournamentInsertPayload,
  teamCreateSchema,
  toSlug,
  tournamentCreateSchema,
  tournamentRegistrationSchema,
} from "../lib/domain/operations";

test("toSlug normalizes casing and separators", () => {
  assert.equal(toSlug("  Kuala Lumpur Open Series  "), "kuala-lumpur-open-series");
  assert.equal(toSlug("___"), "item");
});

test("teamCreateSchema validates basic team input", () => {
  const parsed = teamCreateSchema.safeParse({
    name: "Legit Team",
    region: "MY",
  });
  assert.equal(parsed.success, true);
});

test("tournamentCreateSchema rejects invalid coordinates", () => {
  const parsed = tournamentCreateSchema.safeParse({
    title: "Weekend Cup",
    startsAt: new Date().toISOString(),
    locationLat: 190,
    locationLng: 101.6,
    locationAddress: "Kuala Lumpur",
    maxTeams: 16,
    format: "single_elimination",
    contactInfo: "ops@vouchplay.app",
    approvalMode: "manual",
    region: "MY",
  });

  assert.equal(parsed.success, false);
});

test("buildTournamentInsertPayload maps legacy and v1 tournament fields", () => {
  const parsed = tournamentCreateSchema.parse({
    title: "Weekend Cup",
    startsAt: new Date("2026-02-10T12:00:00.000Z").toISOString(),
    locationLat: 3.139,
    locationLng: 101.6869,
    locationAddress: "Kuala Lumpur",
    maxTeams: 32,
    format: "single_elimination",
    contactInfo: "ops@vouchplay.app",
    approvalMode: "manual",
    region: "MY",
  });

  const payload = buildTournamentInsertPayload(parsed, "user-123");
  assert.equal(payload.organizer_id, "user-123");
  assert.equal(payload.organizer_user_id, "user-123");
  assert.equal(payload.name, "Weekend Cup");
  assert.equal(payload.title, "Weekend Cup");
  assert.equal(payload.slots_total, 32);
  assert.equal(payload.max_teams, 32);
  assert.equal(payload.status, "draft");
});

test("tournamentRegistrationSchema requires uuid team id", () => {
  const parsed = tournamentRegistrationSchema.safeParse({ teamId: "not-a-uuid" });
  assert.equal(parsed.success, false);
});

