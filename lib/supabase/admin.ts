import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { getSupabaseEnv } from "./env";

let cachedAdminClient: SupabaseClient | null = null;

function readServiceRoleKey() {
  return process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
}

export function hasSupabaseServiceRoleKey() {
  return readServiceRoleKey().length > 0;
}

export function createSupabaseAdminClient() {
  if (cachedAdminClient) {
    return cachedAdminClient;
  }

  const serviceRoleKey = readServiceRoleKey();
  if (!serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is required for Supabase admin client usage.");
  }

  const { url } = getSupabaseEnv();
  cachedAdminClient = createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
  return cachedAdminClient;
}

export function __resetSupabaseAdminClientForTests() {
  cachedAdminClient = null;
}
