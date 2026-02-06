import { apiError, apiSuccess } from "@/lib/api/contracts";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { parseJsonBody, teamCreateSchema, toSlug } from "@/lib/domain/operations";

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
    .from("teams")
    .select("id,name,slug,owner_user_id,region,created_at")
    .eq("owner_user_id", user.id)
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
  const parsed = teamCreateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError({
      code: "VALIDATION_FAILED",
      message: "Invalid request",
      details: parsed.error.flatten(),
      status: 400,
    });
  }

  const input = parsed.data;
  const slug = toSlug(input.slug ?? input.name);

  const { data, error } = await supabase
    .from("teams")
    .insert({
      owner_user_id: user.id,
      name: input.name,
      slug,
      description: input.description ?? null,
      region: input.region ?? "MY",
    })
    .select("id,name,slug,owner_user_id,region,created_at")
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
