type RequestWindow = {
  blockedUntil: number;
  count: number;
  windowStart: number;
};

type FailureWindow = {
  blockedUntil: number;
  count: number;
  windowStart: number;
};

export type RequestRateLimitPolicy = {
  blockDurationMs: number;
  maxAttempts: number;
  windowMs: number;
};

export type FailureBackoffPolicy = {
  blockDurationMs: number;
  maxFailures: number;
  windowMs: number;
};

export type RateLimitDecision = {
  allowed: boolean;
  retryAfterSeconds: number;
};

const requestWindows = new Map<string, RequestWindow>();
const failureWindows = new Map<string, FailureWindow>();

let lastSweepAt = 0;
const SWEEP_INTERVAL_MS = 60_000;

function toRetryAfterSeconds(deadlineMs: number, nowMs: number) {
  const remaining = Math.max(0, deadlineMs - nowMs);
  return Math.max(1, Math.ceil(remaining / 1_000));
}

function sweepExpiredEntries(nowMs: number) {
  if (nowMs - lastSweepAt < SWEEP_INTERVAL_MS) return;
  lastSweepAt = nowMs;

  for (const [key, value] of requestWindows) {
    const windowExpired = nowMs - value.windowStart > SWEEP_INTERVAL_MS * 5;
    const blockExpired = value.blockedUntil <= nowMs;
    if (windowExpired && blockExpired) {
      requestWindows.delete(key);
    }
  }

  for (const [key, value] of failureWindows) {
    const windowExpired = nowMs - value.windowStart > SWEEP_INTERVAL_MS * 15;
    const blockExpired = value.blockedUntil <= nowMs;
    if (windowExpired && blockExpired) {
      failureWindows.delete(key);
    }
  }
}

export function checkAndConsumeRateLimit(
  key: string,
  policy: RequestRateLimitPolicy,
  nowMs = Date.now(),
): RateLimitDecision {
  sweepExpiredEntries(nowMs);

  const current =
    requestWindows.get(key) ??
    ({
      blockedUntil: 0,
      count: 0,
      windowStart: nowMs,
    } satisfies RequestWindow);

  if (current.blockedUntil > nowMs) {
    requestWindows.set(key, current);
    return {
      allowed: false,
      retryAfterSeconds: toRetryAfterSeconds(current.blockedUntil, nowMs),
    };
  }
  if (current.blockedUntil > 0 && current.blockedUntil <= nowMs) {
    current.blockedUntil = 0;
    current.count = 0;
    current.windowStart = nowMs;
  }

  if (nowMs - current.windowStart >= policy.windowMs) {
    current.windowStart = nowMs;
    current.count = 0;
  }

  current.count += 1;
  if (current.count > policy.maxAttempts) {
    current.blockedUntil = nowMs + policy.blockDurationMs;
    requestWindows.set(key, current);
    return {
      allowed: false,
      retryAfterSeconds: toRetryAfterSeconds(current.blockedUntil, nowMs),
    };
  }

  requestWindows.set(key, current);
  return { allowed: true, retryAfterSeconds: 0 };
}

export function getFailureBlockStatus(
  key: string,
  nowMs = Date.now(),
): RateLimitDecision {
  sweepExpiredEntries(nowMs);

  const current = failureWindows.get(key);
  if (!current || current.blockedUntil <= nowMs) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  return {
    allowed: false,
    retryAfterSeconds: toRetryAfterSeconds(current.blockedUntil, nowMs),
  };
}

export function recordFailure(
  key: string,
  policy: FailureBackoffPolicy,
  nowMs = Date.now(),
): RateLimitDecision {
  sweepExpiredEntries(nowMs);

  const current =
    failureWindows.get(key) ??
    ({
      blockedUntil: 0,
      count: 0,
      windowStart: nowMs,
    } satisfies FailureWindow);

  if (current.blockedUntil > nowMs) {
    failureWindows.set(key, current);
    return {
      allowed: false,
      retryAfterSeconds: toRetryAfterSeconds(current.blockedUntil, nowMs),
    };
  }
  if (current.blockedUntil > 0 && current.blockedUntil <= nowMs) {
    current.blockedUntil = 0;
    current.count = 0;
    current.windowStart = nowMs;
  }

  if (nowMs - current.windowStart >= policy.windowMs) {
    current.windowStart = nowMs;
    current.count = 0;
  }

  current.count += 1;
  if (current.count >= policy.maxFailures) {
    current.blockedUntil = nowMs + policy.blockDurationMs;
    failureWindows.set(key, current);
    return {
      allowed: false,
      retryAfterSeconds: toRetryAfterSeconds(current.blockedUntil, nowMs),
    };
  }

  failureWindows.set(key, current);
  return { allowed: true, retryAfterSeconds: 0 };
}

export function clearFailureState(key: string) {
  failureWindows.delete(key);
}

export function resetAuthAbuseControlState() {
  requestWindows.clear();
  failureWindows.clear();
  lastSweepAt = 0;
}
