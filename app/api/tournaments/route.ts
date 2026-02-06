import { apiError, apiSuccess } from "@/lib/api/contracts";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  buildTournamentInsertPayload,
  parseJsonBody,
  tournamentCreateSchema,
} from "@/lib/domain/operations";

export async function GET() {
  const supabase = await createServerSupabaseClient();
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

  const { data, error } = await supabase
    .from("tournaments")
    .select("id,title,name,slug,status,starts_at,start_at,created_at")
    .or(`organizer_user_id.eq.${user.id},organizer_id.eq.${user.id}`)
    .order("created_at", { ascending: false });

  if (error) {
    return apiError({
      code: "BAD_REQUEST",
      message: error.message,
      status: 400,
    });
  }

  return apiSuccess(data);
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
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
  const parsed = tournamentCreateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError({
      code: "VALIDATION_FAILED",
      message: "Invalid request",
      details: parsed.error.flatten(),
      status: 400,
    });
  }

  const payload = buildTournamentInsertPayload(parsed.data, user.id);

  const { data, error } = await supabase
    .from("tournaments")
    .insert(payload)
    .select("id,title,name,slug,status,starts_at,start_at,created_at")
    .single();

  if (error) {
    return apiError({
      code: "BAD_REQUEST",
      message: error.message,
      status: 400,
    });
  }

  return apiSuccess(data, 201);
}
