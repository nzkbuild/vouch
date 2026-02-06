import { z } from "zod";

export const teamCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(1000).optional(),
  region: z.string().trim().min(2).max(8).optional(),
});

export const tournamentCreateSchema = z.object({
  title: z.string().trim().min(3).max(120),
  slug: z.string().trim().min(3).max(120).optional(),
  startsAt: z.string().datetime(),
  locationLat: z.number().min(-90).max(90),
  locationLng: z.number().min(-180).max(180),
  locationAddress: z.string().trim().min(5).max(240),
  maxTeams: z.number().int().min(2).max(512),
  format: z.string().trim().min(3).max(40).default("single_elimination"),
  contactInfo: z.string().trim().min(3).max(240),
  approvalMode: z.enum(["auto", "manual"]).default("manual"),
  region: z.string().trim().min(2).max(8).default("MY"),
});

export const tournamentPublishSchema = z.object({
  registrationClosesAt: z.string().datetime().optional(),
});

export const tournamentRegistrationSchema = z.object({
  teamId: z.string().uuid(),
  notes: z.string().trim().max(1000).optional(),
});

export const matchCheckInSchema = z.object({
  teamId: z.string().uuid(),
});

export const matchResultSchema = z.object({
  winnerTeamId: z.string().uuid(),
  score: z.record(z.string().min(1).max(40), z.number().int().min(0).max(999)).optional(),
});

export function toSlug(input: string) {
  const normalized = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  if (!normalized) {
    return "item";
  }
  return normalized;
}

type TournamentCreateInput = z.infer<typeof tournamentCreateSchema>;

export function buildTournamentInsertPayload(input: TournamentCreateInput, userId: string) {
  const slug = toSlug(input.slug ?? input.title);
  const startsAtIso = new Date(input.startsAt).toISOString();

  return {
    organizer_id: userId,
    organizer_user_id: userId,
    name: input.title,
    title: input.title,
    slug,
    start_at: startsAtIso,
    starts_at: startsAtIso,
    location_lat: input.locationLat,
    location_lng: input.locationLng,
    location_address: input.locationAddress,
    visibility_radius_km: 25,
    format: input.format,
    slots_total: input.maxTeams,
    max_teams: input.maxTeams,
    contact_info: input.contactInfo,
    approval_mode: input.approvalMode,
    status: "draft",
    game: "MLBB",
    region: input.region,
  } as const;
}

export async function parseJsonBody(request: Request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
