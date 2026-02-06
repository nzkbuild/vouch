import {
  checkAndConsumeRateLimit as checkAndConsumeRateLimitInMemory,
  clearFailureState as clearFailureStateInMemory,
  getFailureBlockStatus as getFailureBlockStatusInMemory,
  recordFailure as recordFailureInMemory,
  type FailureBackoffPolicy,
  type RateLimitDecision,
  type RequestRateLimitPolicy,
} from "./auth-abuse-controls";
import {
  createSupabaseAdminClient,
  hasSupabaseServiceRoleKey,
} from "../supabase/admin";

type AbuseBucket = "request" | "failure";

type AbuseDecisionRow = {
  allowed: boolean;
  retry_after_seconds: number;
};

function toFallbackDecision(result: RateLimitDecision): RateLimitDecision {
  return {
    allowed: result.allowed,
    retryAfterSeconds: result.retryAfterSeconds,
  };
}

function toNowMs(nowMs?: number) {
  return typeof nowMs === "number" ? nowMs : Date.now();
}

async function consumeViaSharedStore(
  bucket: AbuseBucket,
  key: string,
  nowMs: number,
  policy: RequestRateLimitPolicy | FailureBackoffPolicy,
  blockOnGreaterOrEqual: boolean,
) {
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.rpc("consume_auth_abuse_window", {
    p_bucket: bucket,
    p_key: key,
    p_now_ms: nowMs,
    p_window_ms: policy.windowMs,
    p_max_count:
      "maxAttempts" in policy ? policy.maxAttempts : policy.maxFailures,
    p_block_duration_ms: policy.blockDurationMs,
    p_block_on_gte: blockOnGreaterOrEqual,
  });

  if (error) {
    throw error;
  }

  const row = (data?.[0] ?? null) as AbuseDecisionRow | null;
  if (!row) {
    return { allowed: true, retryAfterSeconds: 0 } satisfies RateLimitDecision;
  }

  return {
    allowed: Boolean(row.allowed),
    retryAfterSeconds: Number(row.retry_after_seconds ?? 0),
  } satisfies RateLimitDecision;
}

async function getFailureStatusViaSharedStore(key: string, nowMs: number) {
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.rpc("get_auth_abuse_block_status", {
    p_bucket: "failure",
    p_key: key,
    p_now_ms: nowMs,
  });

  if (error) {
    throw error;
  }

  const row = (data?.[0] ?? null) as AbuseDecisionRow | null;
  if (!row) {
    return { allowed: true, retryAfterSeconds: 0 } satisfies RateLimitDecision;
  }

  return {
    allowed: Boolean(row.allowed),
    retryAfterSeconds: Number(row.retry_after_seconds ?? 0),
  } satisfies RateLimitDecision;
}

async function clearFailureViaSharedStore(key: string) {
  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.rpc("clear_auth_abuse_window", {
    p_bucket: "failure",
    p_key: key,
  });
  if (error) {
    throw error;
  }
}

export async function checkAndConsumeRateLimit(
  key: string,
  policy: RequestRateLimitPolicy,
  nowMs?: number,
) {
  const now = toNowMs(nowMs);
  if (!hasSupabaseServiceRoleKey()) {
    return toFallbackDecision(checkAndConsumeRateLimitInMemory(key, policy, now));
  }

  try {
    return await consumeViaSharedStore("request", key, now, policy, false);
  } catch (error) {
    console.warn("[auth-abuse-controls] shared request limiter failed, using in-memory fallback", error);
    return toFallbackDecision(checkAndConsumeRateLimitInMemory(key, policy, now));
  }
}

export async function getFailureBlockStatus(key: string, nowMs?: number) {
  const now = toNowMs(nowMs);
  if (!hasSupabaseServiceRoleKey()) {
    return toFallbackDecision(getFailureBlockStatusInMemory(key, now));
  }

  try {
    return await getFailureStatusViaSharedStore(key, now);
  } catch (error) {
    console.warn("[auth-abuse-controls] shared failure status lookup failed, using in-memory fallback", error);
    return toFallbackDecision(getFailureBlockStatusInMemory(key, now));
  }
}

export async function recordFailure(
  key: string,
  policy: FailureBackoffPolicy,
  nowMs?: number,
) {
  const now = toNowMs(nowMs);
  if (!hasSupabaseServiceRoleKey()) {
    return toFallbackDecision(recordFailureInMemory(key, policy, now));
  }

  try {
    return await consumeViaSharedStore("failure", key, now, policy, true);
  } catch (error) {
    console.warn("[auth-abuse-controls] shared failure recorder failed, using in-memory fallback", error);
    return toFallbackDecision(recordFailureInMemory(key, policy, now));
  }
}

export async function clearFailureState(key: string) {
  if (!hasSupabaseServiceRoleKey()) {
    clearFailureStateInMemory(key);
    return;
  }

  try {
    await clearFailureViaSharedStore(key);
  } catch (error) {
    console.warn("[auth-abuse-controls] shared failure clear failed, using in-memory fallback", error);
    clearFailureStateInMemory(key);
  }
}
