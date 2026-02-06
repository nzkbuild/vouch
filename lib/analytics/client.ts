import type { FunnelEventName } from "./events";

type TrackFunnelEventPayload = {
  eventName: FunnelEventName;
  source?: string;
  path?: string;
  properties?: Record<string, unknown>;
};

const ANON_COOKIE_KEY = "vp_anon_id";

function createAnonymousId() {
  return `anon_${crypto.randomUUID()}`;
}

function readCookie(name: string) {
  if (typeof document === "undefined") return null;
  const encodedName = `${encodeURIComponent(name)}=`;
  const cookie = document.cookie.split("; ").find((entry) => entry.startsWith(encodedName));
  if (!cookie) return null;
  return decodeURIComponent(cookie.slice(encodedName.length));
}

function writeCookie(name: string, value: string) {
  if (typeof document === "undefined") return;
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

function getOrCreateAnonymousId() {
  const existing = readCookie(ANON_COOKIE_KEY);
  if (existing) return existing;
  const generated = createAnonymousId();
  writeCookie(ANON_COOKIE_KEY, generated);
  return generated;
}

export function trackFunnelEvent(payload: TrackFunnelEventPayload) {
  if (typeof window === "undefined") return;

  const body = {
    eventName: payload.eventName,
    source: payload.source ?? "web",
    path: payload.path ?? window.location.pathname,
    anonymousId: getOrCreateAnonymousId(),
    properties: payload.properties ?? {},
  };

  void fetch("/api/analytics/events", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    keepalive: true,
  });
}
