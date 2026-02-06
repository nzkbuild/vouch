import { NextResponse } from "next/server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  parseJsonBody,
  tournamentPublishSchema,
} from "@/lib/domain/operations";

type PublishRouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, { params }: PublishRouteContext) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = await parseJsonBody(request);
  const parsed = tournamentPublishSchema.safeParse(body ?? {});
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const patch: {
    status: "active";
    registration_opens_at: string;
    registration_closes_at?: string;
  } = {
    status: "active",
    registration_opens_at: new Date().toISOString(),
  };

  if (parsed.data.registrationClosesAt) {
    patch.registration_closes_at = new Date(parsed.data.registrationClosesAt).toISOString();
  }

  const { data, error } = await supabase
    .from("tournaments")
    .update(patch)
    .eq("id", id)
    .select("id,title,slug,status,registration_opens_at,registration_closes_at");

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }

  if (!data || data.length === 0) {
    return NextResponse.json(
      { success: false, error: "Tournament not found or not allowed" },
      { status: 404 },
    );
  }

  return NextResponse.json({ success: true, data: data[0] });
}

