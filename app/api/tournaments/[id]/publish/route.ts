import { apiError, apiSuccess } from "../../../../../lib/api/contracts";
import {
  canPublishTournament,
  deriveTournamentStart,
  resolvePublishWindow,
} from "../../../../../lib/domain/workflow-guards";
import {
  parseJsonBody,
  tournamentPublishSchema,
} from "../../../../../lib/domain/operations";
import { createServerSupabaseClient } from "../../../../../lib/supabase/server";

type PublishRouteContext = {
  params: Promise<{ id: string }>;
};

type PublishRouteDeps = {
  createServerSupabaseClientImpl?: typeof createServerSupabaseClient;
  now?: () => Date;
};

export function createTournamentPublishHandler({
  createServerSupabaseClientImpl = createServerSupabaseClient,
  now = () => new Date(),
}: PublishRouteDeps = {}) {
  return async function POST(request: Request, { params }: PublishRouteContext) {
    const { id } = await params;
    const supabase = await createServerSupabaseClientImpl();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return apiError({
        code: "UNAUTHORIZED",
        message: "Unauthorized",
        status: 401,
      });
    }

    const body = await parseJsonBody(request);
    const parsed = tournamentPublishSchema.safeParse(body ?? {});
    if (!parsed.success) {
      return apiError({
        code: "VALIDATION_FAILED",
        message: "Invalid request",
        details: parsed.error.flatten(),
        status: 400,
      });
    }

    const { data: tournament, error: tournamentError } = await supabase
      .from("tournaments")
      .select("id,status,starts_at,start_at,organizer_user_id,organizer_id")
      .eq("id", id)
      .or(`organizer_user_id.eq.${user.id},organizer_id.eq.${user.id}`)
      .maybeSingle();

    if (tournamentError) {
      return apiError({
        code: "BAD_REQUEST",
        message: tournamentError.message,
        status: 400,
      });
    }
    if (!tournament) {
      return apiError({
        code: "NOT_FOUND",
        message: "Tournament not found or not allowed",
        status: 404,
      });
    }

    if (!canPublishTournament(tournament.status)) {
      return apiError({
        code: "CONFLICT",
        message: "Tournament cannot be published from its current status.",
        status: 409,
      });
    }

    const tournamentStart = deriveTournamentStart(tournament.starts_at, tournament.start_at);
    if (!tournamentStart) {
      return apiError({
        code: "BAD_REQUEST",
        message: "Tournament start time is required before publish.",
        status: 400,
      });
    }

    const publishWindow = resolvePublishWindow({
      requestedRegistrationClosesAt: parsed.data.registrationClosesAt ?? null,
      tournamentStart,
      now: now(),
    });
    if (!publishWindow.ok) {
      return apiError({
        code: "BAD_REQUEST",
        message: publishWindow.error,
        status: 400,
      });
    }

    const patch = {
      status: "registration_open",
      registration_opens_at: publishWindow.registrationOpensAt,
      registration_closes_at: publishWindow.registrationClosesAt,
    } as const;

    const { data, error } = await supabase
      .from("tournaments")
      .update(patch)
      .eq("id", id)
      .select("id,title,slug,status,registration_opens_at,registration_closes_at")
      .maybeSingle();

    if (error) {
      return apiError({
        code: "BAD_REQUEST",
        message: error.message,
        status: 400,
      });
    }

    if (!data) {
      return apiError({
        code: "NOT_FOUND",
        message: "Tournament not found or not allowed",
        status: 404,
      });
    }

    return apiSuccess(data);
  };
}

export const POST = createTournamentPublishHandler();
