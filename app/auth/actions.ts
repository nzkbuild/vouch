"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { createServerSupabaseClient } from "../../lib/supabase/server";
import { getSiteUrl } from "../../lib/supabase/env";
import {
  logAuthError,
  logAuthInfo,
  logAuthWarning,
  getSafeClientId,
} from "../../lib/observability/auth-logger";
import {
  normalizeAuthError,
  validateEmailAuthInput,
  validateOAuthInput,
} from "./auth-helpers";
import { recordFunnelEvent } from "../../lib/analytics/funnel";
import {
  checkAndConsumeRateLimit,
  clearFailureState,
  getFailureBlockStatus,
  recordFailure,
} from "../../lib/security/auth-abuse-controls-shared";

const POST_AUTH_REDIRECT_PATH = "/dashboard";
const EMAIL_AUTH_REQUEST_POLICY = {
  blockDurationMs: 60_000,
  maxAttempts: 12,
  windowMs: 60_000,
} as const;
const OAUTH_REQUEST_POLICY = {
  blockDurationMs: 60_000,
  maxAttempts: 10,
  windowMs: 60_000,
} as const;
const AUTH_FAILURE_POLICY = {
  blockDurationMs: 15 * 60_000,
  maxFailures: 5,
  windowMs: 15 * 60_000,
} as const;
const UNKNOWN_CLIENT = "unknown";

async function getClientAddress() {
  const headerStore = await headers();
  const forwardedFor = headerStore.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = headerStore.get("x-real-ip")?.trim();
  const cfIp = headerStore.get("cf-connecting-ip")?.trim();
  const candidate = forwardedFor || realIp || cfIp;
  return candidate || UNKNOWN_CLIENT;
}

function toRetryMessage(base: string, retryAfterSeconds: number) {
  const boundedSeconds = Math.max(1, retryAfterSeconds);
  return `${base} Please wait ${boundedSeconds}s and try again.`;
}

function authRedirect(
  mode: "login" | "register",
  params: { error?: string; success?: string },
) {
  const search = new URLSearchParams({ mode });
  if (params.error) search.set("error", params.error);
  if (params.success) search.set("success", params.success);
  redirect(`/auth?${search.toString()}`);
}

export async function authWithEmailAction(formData: FormData) {
  const fallbackMode =
    (formData.get("mode") as "login" | "register" | null) ?? "login";
  const rawEmail = String(formData.get("email") ?? "").trim().toLowerCase();
  const clientAddress = await getClientAddress();
  const safeClientId = getSafeClientId(clientAddress);
  const safeAccountId = getSafeClientId(rawEmail || UNKNOWN_CLIENT);
  const requestKey = `email-request:${clientAddress}`;
  const failureKey = `email-failure:${clientAddress}:${rawEmail || UNKNOWN_CLIENT}`;

  const requestAllowance = await checkAndConsumeRateLimit(
    requestKey,
    EMAIL_AUTH_REQUEST_POLICY,
  );
  if (!requestAllowance.allowed) {
    logAuthWarning("auth.email.rate_limited", {
      clientId: safeClientId,
      retryAfterSeconds: requestAllowance.retryAfterSeconds,
    });
    return authRedirect(fallbackMode, {
      error: toRetryMessage(
        "Too many authentication attempts.",
        requestAllowance.retryAfterSeconds,
      ),
    });
  }

  const failureBlockStatus = await getFailureBlockStatus(failureKey);
  if (!failureBlockStatus.allowed) {
    logAuthWarning("auth.email.blocked_after_failures", {
      clientId: safeClientId,
      accountId: safeAccountId,
      retryAfterSeconds: failureBlockStatus.retryAfterSeconds,
    });
    return authRedirect(fallbackMode, {
      error: toRetryMessage(
        "Too many failed attempts.",
        failureBlockStatus.retryAfterSeconds,
      ),
    });
  }

  const result = validateEmailAuthInput({
    mode: formData.get("mode"),
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!result.success) {
    await recordFailure(failureKey, AUTH_FAILURE_POLICY);
    logAuthWarning("auth.email.invalid_input", {
      clientId: safeClientId,
      accountId: safeAccountId,
      mode: fallbackMode,
    });
    return authRedirect(fallbackMode, { error: "Please check your input and try again." });
  }

  const { mode, email, password, fullName } = result.data;
  const supabase = await createServerSupabaseClient();

  if (mode === "register") {
    const siteUrl = getSiteUrl();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName ?? "",
        },
        emailRedirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(POST_AUTH_REDIRECT_PATH)}`,
      },
    });

    if (error) {
      await recordFailure(failureKey, AUTH_FAILURE_POLICY);
      logAuthWarning("auth.register.failed", {
        clientId: safeClientId,
        accountId: safeAccountId,
        reason: normalizeAuthError("register", error.message),
      });
      return authRedirect("register", { error: normalizeAuthError("register", error.message) });
    }

    if (!data.session) {
      await clearFailureState(failureKey);
      await recordFunnelEvent({
        eventName: "auth_success",
        source: "auth_email",
        path: "/auth",
        userId: data.user?.id ?? null,
        properties: {
          mode: "register",
          requiresEmailVerification: true,
        },
      });
      logAuthInfo("auth.register.pending_email_verification", {
        clientId: safeClientId,
        accountId: safeAccountId,
      });
      return authRedirect("register", {
        success: "Account created. Check your email to verify your account.",
      });
    }

    await clearFailureState(failureKey);
    await recordFunnelEvent({
      eventName: "auth_success",
      source: "auth_email",
      path: "/auth",
      userId: data.user?.id ?? null,
      supabase,
      properties: {
        mode: "register",
        requiresEmailVerification: false,
      },
    });
    logAuthInfo("auth.register.success", {
      clientId: safeClientId,
      accountId: safeAccountId,
    });
    redirect("/dashboard");
  }

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    const failureStatus = await recordFailure(failureKey, AUTH_FAILURE_POLICY);
    if (!failureStatus.allowed) {
      logAuthWarning("auth.login.blocked_after_failures", {
        clientId: safeClientId,
        accountId: safeAccountId,
        retryAfterSeconds: failureStatus.retryAfterSeconds,
      });
      return authRedirect(
        "login",
        {
          error: toRetryMessage(
            "Too many failed attempts.",
            failureStatus.retryAfterSeconds,
          ),
        },
      );
    }
    logAuthWarning("auth.login.failed", {
      clientId: safeClientId,
      accountId: safeAccountId,
      reason: normalizeAuthError("login", error.message),
    });
    return authRedirect("login", { error: normalizeAuthError("login", error.message) });
  }

  await clearFailureState(failureKey);
  const {
    data: { user: signedInUser },
  } = await supabase.auth.getUser();
  await recordFunnelEvent({
    eventName: "auth_success",
    source: "auth_email",
    path: "/auth",
    userId: signedInUser?.id ?? null,
    supabase,
    properties: {
      mode: "login",
    },
  });
  logAuthInfo("auth.login.success", {
    clientId: safeClientId,
    accountId: safeAccountId,
  });
  redirect(POST_AUTH_REDIRECT_PATH);
}

export async function signInWithOAuthAction(formData: FormData) {
  const clientAddress = await getClientAddress();
  const safeClientId = getSafeClientId(clientAddress);
  const requestAllowance = await checkAndConsumeRateLimit(
    `oauth-request:${clientAddress}`,
    OAUTH_REQUEST_POLICY,
  );
  if (!requestAllowance.allowed) {
    logAuthWarning("auth.oauth.rate_limited", {
      clientId: safeClientId,
      retryAfterSeconds: requestAllowance.retryAfterSeconds,
    });
    return authRedirect("login", {
      error: toRetryMessage(
        "Too many OAuth attempts.",
        requestAllowance.retryAfterSeconds,
      ),
    });
  }

  const result = validateOAuthInput({
    provider: formData.get("provider"),
  });

  if (!result.success) {
    logAuthWarning("auth.oauth.invalid_provider", {
      clientId: safeClientId,
      provider: String(formData.get("provider") ?? "unknown"),
    });
    return authRedirect("login", { error: "Unsupported OAuth provider." });
  }

  const supabase = await createServerSupabaseClient();
  const siteUrl = getSiteUrl();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: result.data.provider,
    options: {
      redirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(POST_AUTH_REDIRECT_PATH)}`,
    },
  });

  if (error) {
    logAuthWarning("auth.oauth.start_failed", {
      clientId: safeClientId,
      provider: result.data.provider,
      reason: normalizeAuthError("login", error.message),
    });
    return authRedirect("login", { error: normalizeAuthError("login", error.message) });
  }

  if (!data.url) {
    logAuthError("auth.oauth.missing_redirect_url", "Missing OAuth redirect URL", {
      clientId: safeClientId,
      provider: result.data.provider,
    });
    return authRedirect("login", {
      error: "Unable to start OAuth flow. Try again.",
    });
  }

  logAuthInfo("auth.oauth.redirected", {
    clientId: safeClientId,
    provider: result.data.provider,
  });
  redirect(data.url);
}

export async function signOutAction() {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  redirect("/");
}
