import assert from "node:assert/strict";
import test from "node:test";

import { NextRequest } from "next/server";

import { createUpdateSession } from "../lib/supabase/middleware";

type GetUserResult = {
  data: { user: { id: string; email?: string } | null };
  error: unknown;
};

function getLocationUrl(response: Response) {
  const location = response.headers.get("location");
  assert.ok(location, "Expected redirect location header");
  return new URL(location, "http://localhost");
}

function makeUpdater(getUserImpl: () => Promise<GetUserResult>) {
  return createUpdateSession({
    getSupabaseEnvImpl: () => ({
      url: "https://project.supabase.co",
      anonKey: "anon",
    }),
    createServerClientImpl: () =>
      ({
        auth: {
          getUser: getUserImpl,
        },
      }) as never,
  });
}

test("redirects unauthenticated users from protected routes to login with next path", async () => {
  const updater = makeUpdater(async () => ({
    data: { user: null },
    error: null,
  }));

  const request = new NextRequest("http://localhost/dashboard?tab=1");
  const response = await updater(request);
  const location = getLocationUrl(response);

  assert.equal(response.status, 303);
  assert.equal(location.pathname, "/auth");
  assert.equal(location.searchParams.get("mode"), "login");
  assert.equal(location.searchParams.get("next"), "/dashboard?tab=1");
  assert.match(location.searchParams.get("error") ?? "", /please sign in/i);
});

test("uses verification-failure message when session check throws", async () => {
  const updater = makeUpdater(async () => {
    throw new Error("supabase unavailable");
  });

  const request = new NextRequest("http://localhost/dashboard");
  const response = await updater(request);
  const location = getLocationUrl(response);

  assert.equal(location.pathname, "/auth");
  assert.match(location.searchParams.get("error") ?? "", /could not be verified/i);
});

test("redirects signed-in users away from auth route to safe next target", async () => {
  const updater = makeUpdater(async () => ({
    data: { user: { id: "user-1", email: "player@example.com" } },
    error: null,
  }));

  const request = new NextRequest("http://localhost/auth?next=%2Fdashboard%3Ftab%3D2");
  const response = await updater(request);
  const location = getLocationUrl(response);

  assert.equal(response.status, 303);
  assert.equal(location.pathname, "/dashboard");
  assert.equal(location.searchParams.get("tab"), "2");
});

test("blocks unsafe auth next redirect targets for signed-in users", async () => {
  const updater = makeUpdater(async () => ({
    data: { user: { id: "user-1", email: "player@example.com" } },
    error: null,
  }));

  const request = new NextRequest("http://localhost/auth?next=https://evil.example/phish");
  const response = await updater(request);
  const location = getLocationUrl(response);

  assert.equal(location.pathname, "/dashboard");
});

test("does not treat /dashboardx as protected prefix", async () => {
  const updater = makeUpdater(async () => ({
    data: { user: null },
    error: null,
  }));

  const request = new NextRequest("http://localhost/dashboardx");
  const response = await updater(request);

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("location"), null);
});
