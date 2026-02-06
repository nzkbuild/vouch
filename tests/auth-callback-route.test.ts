import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { NextRequest } from "next/server";

import { createAuthCallbackHandler } from "../app/auth/callback/route";
import { resetAuthAbuseControlState } from "../lib/security/auth-abuse-controls";

beforeEach(() => {
  resetAuthAbuseControlState();
});

function getLocationUrl(response: Response) {
  const location = response.headers.get("location");
  assert.ok(location, "Expected redirect location header");
  return new URL(location, "http://localhost");
}

test("callback redirects to login when oauth provider returns an error", async () => {
  const handler = createAuthCallbackHandler();
  const request = new NextRequest(
    "http://localhost/auth/callback?error=access_denied&error_description=cancelled",
  );

  const response = await handler(request);
  const location = getLocationUrl(response);

  assert.equal(location.pathname, "/auth");
  assert.equal(location.searchParams.get("mode"), "login");
  assert.match(
    location.searchParams.get("error") ?? "",
    /cancelled or failed/i,
  );
});

test("callback redirects to login when code is missing", async () => {
  const handler = createAuthCallbackHandler();
  const request = new NextRequest("http://localhost/auth/callback?next=%2Fdashboard");

  const response = await handler(request);
  const location = getLocationUrl(response);

  assert.equal(location.pathname, "/auth");
  assert.equal(location.searchParams.get("mode"), "login");
  assert.match(location.searchParams.get("error") ?? "", /missing authorization code/i);
});

test("callback redirects to safe next path on successful code exchange", async () => {
  const handler = createAuthCallbackHandler({
    createServerSupabaseClientImpl: async () =>
      ({
        auth: {
          exchangeCodeForSession: async () => ({ error: null }),
          getUser: async () => ({
            data: { user: { id: "00000000-0000-0000-0000-000000000001" } },
          }),
        },
        from: () => ({
          insert: async () => ({ error: null }),
        }),
      }) as never,
  });

  const request = new NextRequest(
    "http://localhost/auth/callback?code=abc123&next=%2Fdashboard%3Ftab%3D1",
  );

  const response = await handler(request);
  const location = getLocationUrl(response);

  assert.equal(location.pathname, "/dashboard");
  assert.equal(location.searchParams.get("tab"), "1");
});

test("callback blocks external next redirects", async () => {
  const handler = createAuthCallbackHandler({
    createServerSupabaseClientImpl: async () =>
      ({
        auth: {
          exchangeCodeForSession: async () => ({ error: null }),
          getUser: async () => ({
            data: { user: { id: "00000000-0000-0000-0000-000000000001" } },
          }),
        },
        from: () => ({
          insert: async () => ({ error: null }),
        }),
      }) as never,
  });

  const request = new NextRequest(
    "http://localhost/auth/callback?code=abc123&next=https://evil.example/steal",
  );

  const response = await handler(request);
  const location = getLocationUrl(response);

  assert.equal(location.pathname, "/dashboard");
});

test("callback redirects to login when exchangeCodeForSession fails", async () => {
  const handler = createAuthCallbackHandler({
    createServerSupabaseClientImpl: async () =>
      ({
        auth: {
          exchangeCodeForSession: async () => ({
            error: { message: "exchange failed" },
          }),
        },
      }) as never,
  });

  const request = new NextRequest("http://localhost/auth/callback?code=abc123");
  const response = await handler(request);
  const location = getLocationUrl(response);

  assert.equal(location.pathname, "/auth");
  assert.equal(location.searchParams.get("mode"), "login");
  assert.match(location.searchParams.get("error") ?? "", /unable to complete sign-in/i);
});
