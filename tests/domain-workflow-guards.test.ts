import assert from "node:assert/strict";
import test from "node:test";

import {
  canPublishTournament,
  deriveTournamentStart,
  isCapacityExceeded,
  isRegistrationOpenStatus,
  isWithinRegistrationWindow,
  resolvePublishWindow,
} from "../lib/domain/workflow-guards";

test("canPublishTournament only allows draft status", () => {
  assert.equal(canPublishTournament("draft"), true);
  assert.equal(canPublishTournament("DRAFT"), true);
  assert.equal(canPublishTournament("registration_open"), false);
  assert.equal(canPublishTournament("active"), false);
});

test("deriveTournamentStart reads starts_at then legacy start_at", () => {
  const primary = deriveTournamentStart("2026-02-10T10:00:00.000Z", null);
  assert.ok(primary);
  assert.equal(primary?.toISOString(), "2026-02-10T10:00:00.000Z");

  const legacy = deriveTournamentStart(null, "2026-02-11T10:00:00.000Z");
  assert.ok(legacy);
  assert.equal(legacy?.toISOString(), "2026-02-11T10:00:00.000Z");

  assert.equal(deriveTournamentStart(null, null), null);
  assert.equal(deriveTournamentStart("not-a-date", null), null);
});

test("resolvePublishWindow defaults close time to tournament start", () => {
  const now = new Date("2026-02-06T10:00:00.000Z");
  const start = new Date("2026-02-07T10:00:00.000Z");

  const result = resolvePublishWindow({
    requestedRegistrationClosesAt: null,
    tournamentStart: start,
    now,
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.registrationOpensAt, now.toISOString());
  assert.equal(result.registrationClosesAt, start.toISOString());
});

test("resolvePublishWindow rejects close time after tournament start", () => {
  const now = new Date("2026-02-06T10:00:00.000Z");
  const start = new Date("2026-02-07T10:00:00.000Z");

  const result = resolvePublishWindow({
    requestedRegistrationClosesAt: "2026-02-07T12:00:00.000Z",
    tournamentStart: start,
    now,
  });

  assert.equal(result.ok, false);
});

test("isRegistrationOpenStatus accepts active and registration_open", () => {
  assert.equal(isRegistrationOpenStatus("active"), true);
  assert.equal(isRegistrationOpenStatus("registration_open"), true);
  assert.equal(isRegistrationOpenStatus("draft"), false);
});

test("isWithinRegistrationWindow enforces open and close boundaries", () => {
  const tooEarly = isWithinRegistrationWindow({
    now: new Date("2026-02-06T10:00:00.000Z"),
    opensAt: "2026-02-06T11:00:00.000Z",
    closesAt: "2026-02-06T13:00:00.000Z",
  });
  assert.equal(tooEarly.ok, false);

  const tooLate = isWithinRegistrationWindow({
    now: new Date("2026-02-06T14:00:00.000Z"),
    opensAt: "2026-02-06T11:00:00.000Z",
    closesAt: "2026-02-06T13:00:00.000Z",
  });
  assert.equal(tooLate.ok, false);

  const valid = isWithinRegistrationWindow({
    now: new Date("2026-02-06T12:00:00.000Z"),
    opensAt: "2026-02-06T11:00:00.000Z",
    closesAt: "2026-02-06T13:00:00.000Z",
  });
  assert.equal(valid.ok, true);
});

test("isCapacityExceeded enforces max teams", () => {
  assert.equal(isCapacityExceeded({ currentRegistrations: 15, maxTeams: 16 }), false);
  assert.equal(isCapacityExceeded({ currentRegistrations: 16, maxTeams: 16 }), true);
  assert.equal(isCapacityExceeded({ currentRegistrations: 17, maxTeams: 16 }), true);
});
