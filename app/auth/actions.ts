"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { createServerSupabaseClient } from "../../lib/supabase/server";
import {
  normalizeAuthError,
  toSafeOrigin,
  validateEmailAuthInput,
  validateOAuthInput,
} from "./auth-helpers";
import {
  checkAndConsumeRateLimit,
  clearFailureState,
  getFailureBlockStatus,
  recordFailure,
} from "../../lib/security/auth-abuse-controls";

const FALLBACK_SITE_URL = "http://localhost:3000";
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

async function getSiteUrl() {
  const configuredOrigin = toSafeOrigin(process.env.NEXT_PUBLIC_SITE_URL);
  if (configuredOrigin) return configuredOrigin;

  const headerStore = await headers();
  const forwardedHost = headerStore.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || headerStore.get("host")?.trim();
  const forwardedProto = headerStore.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const protocol = forwardedProto === "https" || forwardedProto === "http" ? forwardedProto : "http";

  if (host) {
    const derivedOrigin = toSafeOrigin(`${protocol}://${host}`);
    if (derivedOrigin) return derivedOrigin;
  }

  return FALLBACK_SITE_URL;
}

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
  const requestKey = `email-request:${clientAddress}`;
  const failureKey = `email-failure:${clientAddress}:${rawEmail || UNKNOWN_CLIENT}`;

  const requestAllowance = checkAndConsumeRateLimit(
    requestKey,
    EMAIL_AUTH_REQUEST_POLICY,
  );
  if (!requestAllowance.allowed) {
    return authRedirect(fallbackMode, {
      error: toRetryMessage(
        "Too many authentication attempts.",
        requestAllowance.retryAfterSeconds,
      ),
    });
  }

  const failureBlockStatus = getFailureBlockStatus(failureKey);
  if (!failureBlockStatus.allowed) {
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
    recordFailure(failureKey, AUTH_FAILURE_POLICY);
    return authRedirect(fallbackMode, { error: "Please check your input and try again." });
  }

  const { mode, email, password, fullName } = result.data;
  const supabase = await createServerSupabaseClient();

  if (mode === "register") {
    const siteUrl = await getSiteUrl();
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
      recordFailure(failureKey, AUTH_FAILURE_POLICY);
      return authRedirect("register", { error: normalizeAuthError("register", error.message) });
    }

    if (!data.session) {
      clearFailureState(failureKey);
      return authRedirect("register", {
        success: "Account created. Check your email to verify your account.",
      });
    }

    clearFailureState(failureKey);
    redirect("/dashboard");
  }

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    const failureStatus = recordFailure(failureKey, AUTH_FAILURE_POLICY);
    if (!failureStatus.allowed) {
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
    return authRedirect("login", { error: normalizeAuthError("login", error.message) });
  }

  clearFailureState(failureKey);
  redirect(POST_AUTH_REDIRECT_PATH);
}

export async function signInWithOAuthAction(formData: FormData) {
  const clientAddress = await getClientAddress();
  const requestAllowance = checkAndConsumeRateLimit(
    `oauth-request:${clientAddress}`,
    OAUTH_REQUEST_POLICY,
  );
  if (!requestAllowance.allowed) {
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
    return authRedirect("login", { error: "Unsupported OAuth provider." });
  }

  const supabase = await createServerSupabaseClient();
  const siteUrl = await getSiteUrl();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: result.data.provider,
    options: {
      redirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(POST_AUTH_REDIRECT_PATH)}`,
    },
  });

  if (error) {
    return authRedirect("login", { error: normalizeAuthError("login", error.message) });
  }

  if (!data.url) {
    return authRedirect("login", {
      error: "Unable to start OAuth flow. Try again.",
    });
  }

  redirect(data.url);
}

export async function signOutAction() {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  redirect("/");
}
