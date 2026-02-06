import { apiError, apiSuccess } from "../../../../../lib/api/contracts";
import {
  isCapacityExceeded,
  isRegistrationOpenStatus,
  isWithinRegistrationWindow,
} from "../../../../../lib/domain/workflow-guards";
import {
  parseJsonBody,
  tournamentRegistrationSchema,
} from "../../../../../lib/domain/operations";
import { recordFunnelEvent } from "../../../../../lib/analytics/funnel";
import { createServerSupabaseClient } from "../../../../../lib/supabase/server";

type RegisterRouteContext = {
  params: Promise<{ id: string }>;
};

type RegisterRouteDeps = {
  createServerSupabaseClientImpl?: typeof createServerSupabaseClient;
  now?: () => Date;
};

export function createTournamentRegisterHandler({
  createServerSupabaseClientImpl = createServerSupabaseClient,
  now = () => new Date(),
}: RegisterRouteDeps = {}) {
  return async function POST(request: Request, { params }: RegisterRouteContext) {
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
    const parsed = tournamentRegistrationSchema.safeParse(body);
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
      .select("id,status,registration_opens_at,registration_closes_at,max_teams,slots_total")
      .eq("id", id)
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
        message: "Tournament not found.",
        status: 404,
      });
    }

    if (!isRegistrationOpenStatus(tournament.status)) {
      return apiError({
        code: "CONFLICT",
        message: "Tournament registration is not open.",
        status: 409,
      });
    }

    const registrationWindow = isWithinRegistrationWindow({
      now: now(),
      opensAt: tournament.registration_opens_at,
      closesAt: tournament.registration_closes_at,
    });
    if (!registrationWindow.ok) {
      return apiError({
        code: "CONFLICT",
        message: registrationWindow.error,
        status: 409,
      });
    }

    const { data: isManager, error: managerError } = await supabase.rpc("is_team_manager", {
      team_uuid: parsed.data.teamId,
    });
    if (managerError) {
      return apiError({
        code: "BAD_REQUEST",
        message: managerError.message,
        status: 400,
      });
    }
    if (!isManager) {
      return apiError({
        code: "FORBIDDEN",
        message: "You do not have permission to register this team.",
        status: 403,
      });
    }

    const { count, error: countError } = await supabase
      .from("tournament_registrations")
      .select("id", { count: "exact", head: true })
      .eq("tournament_id", id)
      .in("status", ["pending", "approved"]);
    if (countError) {
      return apiError({
        code: "BAD_REQUEST",
        message: countError.message,
        status: 400,
      });
    }

    if (
      isCapacityExceeded({
        currentRegistrations: count ?? 0,
        maxTeams: tournament.max_teams ?? tournament.slots_total ?? 16,
      })
    ) {
      return apiError({
        code: "CONFLICT",
        message: "Registration cap reached for this tournament.",
        status: 409,
      });
    }

    const { data, error } = await supabase
      .from("tournament_registrations")
      .insert({
        tournament_id: id,
        team_id: parsed.data.teamId,
        submitted_by_user_id: user.id,
        status: "pending",
        notes: parsed.data.notes ?? null,
      })
      .select("id,tournament_id,team_id,status,created_at")
      .single();

    if (error) {
      const message =
        error.code === "23505"
          ? "Team is already registered for this tournament."
          : error.message;
      return apiError({
        code: error.code === "23505" ? "CONFLICT" : "BAD_REQUEST",
        message,
        status: error.code === "23505" ? 409 : 400,
      });
    }

    await recordFunnelEvent({
      eventName: "tournament_registration_submitted",
      source: "dashboard_api",
      path: `/api/tournaments/${id}/register`,
      userId: user.id,
      supabase,
      properties: {
        tournamentId: id,
        teamId: parsed.data.teamId,
        registrationId: data.id,
      },
    });

    return apiSuccess(data, 201);
  };
}

export const POST = createTournamentRegisterHandler();
