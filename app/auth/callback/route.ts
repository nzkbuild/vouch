import { NextResponse, type NextRequest } from "next/server";

import { createServerSupabaseClient } from "../../../lib/supabase/server";
import { checkAndConsumeRateLimit } from "../../../lib/security/auth-abuse-controls";

const POST_AUTH_REDIRECT_PATH = "/dashboard";
const CALLBACK_REQUEST_POLICY = {
  blockDurationMs: 60_000,
  maxAttempts: 30,
  windowMs: 60_000,
} as const;

function sanitizeNextPath(value: string | null) {
  if (!value) return POST_AUTH_REDIRECT_PATH;
  if (!value.startsWith("/") || value.startsWith("//")) return POST_AUTH_REDIRECT_PATH;

  try {
    const parsed = new URL(value, "http://localhost");
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return POST_AUTH_REDIRECT_PATH;
  }
}

function toAuthErrorRedirect(requestUrl: URL, message: string) {
  const redirectUrl = new URL("/auth", requestUrl);
  redirectUrl.searchParams.set("mode", "login");
  redirectUrl.searchParams.set("error", message);
  return NextResponse.redirect(redirectUrl);
}

function getClientAddressFromRequest(request: NextRequest) {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  return forwardedFor || realIp || cfIp || "unknown";
}

type CallbackHandlerDeps = {
  createServerSupabaseClientImpl?: typeof createServerSupabaseClient;
};

export function createAuthCallbackHandler({
  createServerSupabaseClientImpl = createServerSupabaseClient,
}: CallbackHandlerDeps = {}) {
  return async function GET(request: NextRequest) {
    const requestUrl = new URL(request.url);
    const callbackLimit = checkAndConsumeRateLimit(
      `auth-callback-request:${getClientAddressFromRequest(request)}`,
      CALLBACK_REQUEST_POLICY,
    );
    if (!callbackLimit.allowed) {
      return toAuthErrorRedirect(
        requestUrl,
        `Too many callback attempts. Please wait ${callbackLimit.retryAfterSeconds}s and try again.`,
      );
    }

    const code = requestUrl.searchParams.get("code");
    const nextPath = sanitizeNextPath(requestUrl.searchParams.get("next"));
    const oauthError = requestUrl.searchParams.get("error");
    const oauthErrorDescription = requestUrl.searchParams.get("error_description");

    if (oauthError || oauthErrorDescription) {
      return toAuthErrorRedirect(requestUrl, "OAuth sign-in was cancelled or failed. Please try again.");
    }

    if (!code) {
      return toAuthErrorRedirect(requestUrl, "Missing authorization code. Please sign in again.");
    }

    try {
      const supabase = await createServerSupabaseClientImpl();
      const { error } = await supabase.auth.exchangeCodeForSession(code);

      if (error) {
        return toAuthErrorRedirect(requestUrl, "Unable to complete sign-in. Please try again.");
      }
    } catch {
      return toAuthErrorRedirect(requestUrl, "Unable to complete sign-in. Please try again.");
    }

    return NextResponse.redirect(new URL(nextPath, request.url));
  };
}

export const GET = createAuthCallbackHandler();
