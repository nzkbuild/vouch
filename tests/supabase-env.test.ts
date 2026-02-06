import assert from "node:assert/strict";
import test from "node:test";

import {
  __resetEnvCacheForTests,
  getSiteUrl,
  getSupabaseEnv,
} from "../lib/supabase/env";

const ORIGINAL_ENV = { ...process.env };

function applyEnv(values: Record<string, string | undefined>) {
  process.env = { ...ORIGINAL_ENV, ...values };
  __resetEnvCacheForTests();
}

test("getSupabaseEnv returns validated values", () => {
  applyEnv({
    NEXT_PUBLIC_SITE_URL: "https://vouchplay.app",
    NEXT_PUBLIC_SUPABASE_URL: "https://project-ref.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_abcdefghijklmnopqrstuvwxyz",
  });

  const env = getSupabaseEnv();
  assert.equal(env.url, "https://project-ref.supabase.co");
  assert.equal(
    env.anonKey,
    "sb_publishable_abcdefghijklmnopqrstuvwxyz",
  );
  assert.equal(getSiteUrl(), "https://vouchplay.app");
});

test("getSupabaseEnv throws when supabase url is missing", () => {
  applyEnv({
    NEXT_PUBLIC_SITE_URL: "https://vouchplay.app",
    NEXT_PUBLIC_SUPABASE_URL: "",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_abcdefghijklmnopqrstuvwxyz",
  });

  assert.throws(
    () => getSupabaseEnv(),
    /NEXT_PUBLIC_SUPABASE_URL is required/i,
  );
});

test("getSupabaseEnv throws when anon key looks like placeholder", () => {
  applyEnv({
    NEXT_PUBLIC_SITE_URL: "https://vouchplay.app",
    NEXT_PUBLIC_SUPABASE_URL: "https://project-ref.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "YOUR_SUPABASE_ANON_KEY",
  });

  assert.throws(
    () => getSupabaseEnv(),
    /anon[_\s]key appears invalid/i,
  );
});

test.after(() => {
  process.env = ORIGINAL_ENV;
  __resetEnvCacheForTests();
});
