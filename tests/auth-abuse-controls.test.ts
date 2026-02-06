import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import {
  checkAndConsumeRateLimit,
  clearFailureState,
  getFailureBlockStatus,
  recordFailure,
  resetAuthAbuseControlState,
} from "../lib/security/auth-abuse-controls";

beforeEach(() => {
  resetAuthAbuseControlState();
});

test("request limiter blocks after threshold and re-allows after cooldown", () => {
  const policy = {
    blockDurationMs: 1_000,
    maxAttempts: 2,
    windowMs: 5_000,
  };

  const t0 = 1_000;
  assert.equal(checkAndConsumeRateLimit("key-a", policy, t0).allowed, true);
  assert.equal(checkAndConsumeRateLimit("key-a", policy, t0 + 1).allowed, true);

  const blocked = checkAndConsumeRateLimit("key-a", policy, t0 + 2);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);

  const stillBlocked = checkAndConsumeRateLimit("key-a", policy, t0 + 500);
  assert.equal(stillBlocked.allowed, false);

  const unblocked = checkAndConsumeRateLimit("key-a", policy, t0 + 1_100);
  assert.equal(unblocked.allowed, true);
});

test("failure tracker blocks after repeated failures and clears when requested", () => {
  const policy = {
    blockDurationMs: 10_000,
    maxFailures: 3,
    windowMs: 10_000,
  };
  const key = "failure-key";
  const t0 = 5_000;

  assert.equal(recordFailure(key, policy, t0).allowed, true);
  assert.equal(recordFailure(key, policy, t0 + 1).allowed, true);

  const blocked = recordFailure(key, policy, t0 + 2);
  assert.equal(blocked.allowed, false);

  const statusBlocked = getFailureBlockStatus(key, t0 + 3);
  assert.equal(statusBlocked.allowed, false);

  clearFailureState(key);
  const statusCleared = getFailureBlockStatus(key, t0 + 4);
  assert.equal(statusCleared.allowed, true);
});

test("failure tracker resets counter when window elapses", () => {
  const policy = {
    blockDurationMs: 10_000,
    maxFailures: 3,
    windowMs: 100,
  };
  const key = "window-reset-key";
  const t0 = 10_000;

  assert.equal(recordFailure(key, policy, t0).allowed, true);
  assert.equal(recordFailure(key, policy, t0 + 10).allowed, true);
  assert.equal(recordFailure(key, policy, t0 + 200).allowed, true);
  assert.equal(getFailureBlockStatus(key, t0 + 201).allowed, true);
});
