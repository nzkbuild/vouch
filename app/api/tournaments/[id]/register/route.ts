import { NextResponse } from "next/server";

import { recordFunnelEvent } from "@/lib/analytics/funnel";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  parseJsonBody,
  tournamentRegistrationSchema,
} from "@/lib/domain/operations";

type RegisterRouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, { params }: RegisterRouteContext) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = await parseJsonBody(request);
  const parsed = tournamentRegistrationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 },
    );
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
    return NextResponse.json({ success: false, error: message }, { status: 400 });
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

  return NextResponse.json({ success: true, data }, { status: 201 });
}
