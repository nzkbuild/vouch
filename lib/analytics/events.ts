export const funnelEventNames = [
  "landing_cta_click",
  "auth_success",
  "tournament_registration_submitted",
] as const;

export type FunnelEventName = (typeof funnelEventNames)[number];

export function isFunnelEventName(value: string): value is FunnelEventName {
  return (funnelEventNames as readonly string[]).includes(value);
}
