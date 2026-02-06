import { apiError, apiSuccess } from "../../../../../lib/api/contracts";
import { matchResultSchema, parseJsonBody } from "../../../../../lib/domain/operations";
import { createServerSupabaseClient } from "../../../../../lib/supabase/server";

type MatchResultRouteContext = {
  params: Promise<{ id: string }>;
};

type MatchResultRouteDeps = {
  createServerSupabaseClientImpl?: typeof createServerSupabaseClient;
  now?: () => Date;
};

async function hasTournamentControlAccess({
  supabase,
  tournamentId,
  userId,
}: {
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>;
  tournamentId: string;
  userId: string;
}) {
  const [{ data: tournament, error: tournamentError }, { data: roleData, error: roleError }] =
    await Promise.all([
      supabase
        .from("tournaments")
        .select("id")
        .eq("id", tournamentId)
        .or(`organizer_user_id.eq.${userId},organizer_id.eq.${userId}`)
        .maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", userId).maybeSingle(),
    ]);

  if (tournamentError) {
    return { ok: false as const, error: tournamentError.message };
  }
  if (roleError) {
    return { ok: false as const, error: roleError.message };
  }

  return {
    ok: true as const,
    allowed: Boolean(tournament) || roleData?.role === "admin",
  };
}

export function createMatchResultHandler({
  createServerSupabaseClientImpl = createServerSupabaseClient,
  now = () => new Date(),
}: MatchResultRouteDeps = {}) {
  return async function POST(request: Request, { params }: MatchResultRouteContext) {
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
    const parsed = matchResultSchema.safeParse(body);
    if (!parsed.success) {
      return apiError({
        code: "VALIDATION_FAILED",
        message: "Invalid request",
        details: parsed.error.flatten(),
        status: 400,
      });
    }

    const { data: match, error: matchError } = await supabase
      .from("matches")
      .select("id,tournament_id,status,team_a_id,team_b_id,started_at")
      .eq("id", id)
      .maybeSingle();

    if (matchError) {
      return apiError({
        code: "BAD_REQUEST",
        message: matchError.message,
        status: 400,
      });
    }
    if (!match) {
      return apiError({
        code: "NOT_FOUND",
        message: "Match not found.",
        status: 404,
      });
    }

    const normalizedStatus = (match.status ?? "").toLowerCase();
    if (normalizedStatus !== "scheduled" && normalizedStatus !== "in_progress") {
      return apiError({
        code: "CONFLICT",
        message: "Match result cannot be submitted from its current status.",
        status: 409,
      });
    }

    const winnerInMatch =
      parsed.data.winnerTeamId === match.team_a_id || parsed.data.winnerTeamId === match.team_b_id;
    if (!winnerInMatch) {
      return apiError({
        code: "BAD_REQUEST",
        message: "Winner team must be one of the teams assigned to this match.",
        status: 400,
      });
    }

    const controlAccess = await hasTournamentControlAccess({
      supabase,
      tournamentId: match.tournament_id,
      userId: user.id,
    });
    if (!controlAccess.ok) {
      return apiError({
        code: "BAD_REQUEST",
        message: controlAccess.error,
        status: 400,
      });
    }
    if (!controlAccess.allowed) {
      return apiError({
        code: "FORBIDDEN",
        message: "You do not have permission to submit match results.",
        status: 403,
      });
    }

    const timestamp = now().toISOString();
    const { data: updated, error: updateError } = await supabase
      .from("matches")
      .update({
        status: "completed",
        winner_team_id: parsed.data.winnerTeamId,
        score_json: parsed.data.score ?? null,
        started_at: match.started_at ?? timestamp,
        ended_at: timestamp,
        reported_by_user_id: user.id,
      })
      .eq("id", id)
      .select(
        "id,tournament_id,status,winner_team_id,score_json,started_at,ended_at,reported_by_user_id",
      )
      .maybeSingle();

    if (updateError) {
      return apiError({
        code: "BAD_REQUEST",
        message: updateError.message,
        status: 400,
      });
    }
    if (!updated) {
      return apiError({
        code: "NOT_FOUND",
        message: "Match not found.",
        status: 404,
      });
    }

    return apiSuccess(updated);
  };
}

export const POST = createMatchResultHandler();
