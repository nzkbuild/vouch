import type { SupabaseClient } from "@supabase/supabase-js";

import type { FunnelEventName } from "./events";
import {
  createSupabaseAdminClient,
  hasSupabaseServiceRoleKey,
} from "../supabase/admin";

type FunnelProperties = Record<string, unknown>;

type RecordFunnelEventInput = {
  eventName: FunnelEventName;
  source?: string;
  path?: string | null;
  userId?: string | null;
  anonymousId?: string | null;
  properties?: FunnelProperties;
  supabase?: SupabaseClient;
};

function toSafeSource(source: string | undefined) {
  const value = source?.trim();
  if (!value) {
    return "web";
  }
  return value.slice(0, 64);
}

function toSafePath(path: string | null | undefined) {
  if (!path) return null;
  return path.slice(0, 512);
}

function toSafeAnonymousId(value: string | null | undefined) {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, 120);
}

export async function recordFunnelEvent({
  eventName,
  source,
  path,
  userId,
  anonymousId,
  properties,
  supabase,
}: RecordFunnelEventInput) {
  const writer =
    supabase ??
    (hasSupabaseServiceRoleKey() ? createSupabaseAdminClient() : null);
  if (!writer) {
    return false;
  }

  const payload = {
    event_name: eventName,
    source: toSafeSource(source),
    path: toSafePath(path),
    user_id: userId ?? null,
    anonymous_id: toSafeAnonymousId(anonymousId),
    properties: properties ?? {},
  };

  const { error } = await writer.from("product_funnel_events").insert(payload);
  if (error) {
    console.warn("[funnel] failed to record event", {
      eventName,
      reason: error.message,
    });
    return false;
  }

  return true;
}
