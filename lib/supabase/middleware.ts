import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import { getSupabaseEnv } from "./env";

const PROTECTED_PREFIXES = ["/dashboard"];
const AUTH_ROUTE = "/auth";
const AUTH_CALLBACK_ROUTE = "/auth/callback";
const DEFAULT_POST_LOGIN_REDIRECT = "/dashboard";

function isPathInPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function sanitizeNextPath(value: string | null) {
  if (!value) return DEFAULT_POST_LOGIN_REDIRECT;
  if (!value.startsWith("/") || value.startsWith("//")) return DEFAULT_POST_LOGIN_REDIRECT;

  try {
    const parsed = new URL(value, "http://localhost");
    const pathname = parsed.pathname;
    const path = `${pathname}${parsed.search}${parsed.hash}`;

    if (
      pathname === AUTH_ROUTE ||
      isPathInPrefix(pathname, AUTH_ROUTE) ||
      pathname === AUTH_CALLBACK_ROUTE
    ) {
      return DEFAULT_POST_LOGIN_REDIRECT;
    }

    return path;
  } catch {
    return DEFAULT_POST_LOGIN_REDIRECT;
  }
}

type SessionUpdaterDeps = {
  createServerClientImpl?: typeof createServerClient;
  getSupabaseEnvImpl?: typeof getSupabaseEnv;
};

export function createUpdateSession({
  createServerClientImpl = createServerClient,
  getSupabaseEnvImpl = getSupabaseEnv,
}: SessionUpdaterDeps = {}) {
  return async function updateSession(request: NextRequest) {
    let response = NextResponse.next({
      request,
    });
    type CookieToSet = {
      name: string;
      value: string;
      options: Parameters<typeof response.cookies.set>[2];
    };

    const { url, anonKey } = getSupabaseEnvImpl();
    const supabase = createServerClientImpl(url, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          response = NextResponse.next({
            request,
          });

          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    });

    let user: Awaited<ReturnType<typeof supabase.auth.getUser>>["data"]["user"] = null;
    let failedToVerifySession = false;
    try {
      const {
        data: { user: fetchedUser },
        error,
      } = await supabase.auth.getUser();
      user = fetchedUser;
      failedToVerifySession = Boolean(error);
    } catch {
      failedToVerifySession = true;
    }

    const pathname = request.nextUrl.pathname;

    const isProtectedRoute = PROTECTED_PREFIXES.some((path) =>
      isPathInPrefix(pathname, path),
    );
    const isAuthPage = pathname === AUTH_ROUTE;

    if (isProtectedRoute && !user) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = AUTH_ROUTE;
      redirectUrl.search = "";
      redirectUrl.searchParams.set("mode", "login");
      redirectUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
      if (failedToVerifySession) {
        redirectUrl.searchParams.set(
          "error",
          "Your session could not be verified. Please sign in again.",
        );
      } else {
        redirectUrl.searchParams.set("error", "Please sign in to continue.");
      }
      return NextResponse.redirect(redirectUrl, 303);
    }

    if (isAuthPage && user) {
      const redirectPath = sanitizeNextPath(request.nextUrl.searchParams.get("next"));
      return NextResponse.redirect(new URL(redirectPath, request.url), 303);
    }

    return response;
  };
}

export const updateSession = createUpdateSession();
