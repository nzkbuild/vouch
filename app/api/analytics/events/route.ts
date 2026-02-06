import { z } from "zod";

import { apiError, apiSuccess } from "@/lib/api/contracts";
import { isFunnelEventName } from "@/lib/analytics/events";
import { recordFunnelEvent } from "@/lib/analytics/funnel";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const analyticsEventSchema = z.object({
  eventName: z.string().min(1).max(80),
  source: z.string().trim().min(1).max(64).optional(),
  path: z.string().trim().max(512).optional(),
  anonymousId: z.string().trim().max(120).optional(),
  properties: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(request: Request) {
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return apiError({
      code: "VALIDATION_FAILED",
      message: "Invalid JSON body",
      status: 400,
    });
  }

  const parsed = analyticsEventSchema.safeParse(body);
  if (!parsed.success) {
    return apiError({
      code: "VALIDATION_FAILED",
      message: "Invalid event payload",
      details: parsed.error.flatten(),
      status: 400,
    });
  }

  const { eventName, source, path, anonymousId, properties } = parsed.data;
  if (!isFunnelEventName(eventName)) {
    return apiError({
      code: "VALIDATION_FAILED",
      message: "Unsupported eventName",
      status: 400,
    });
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const recorded = await recordFunnelEvent({
    eventName,
    source,
    path,
    anonymousId,
    properties,
    userId: user?.id ?? null,
    supabase: user ? supabase : undefined,
  });

  if (!recorded) {
    return apiSuccess(
      {
        accepted: false,
        reason: "Analytics backend unavailable.",
      },
      202,
    );
  }

  return apiSuccess({ accepted: true }, 202);
}
