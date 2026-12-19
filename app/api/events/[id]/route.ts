import type { NextRequest } from "next/server";
import { EVENT_SELECT, mapEvent, type EventRow } from "@/lib/event-service";
import { fail, handleUnexpectedError, ok } from "@/lib/http";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isUuid(id)) {
    return fail("INVALID_ID", "Event id must be a valid UUID.", 400);
  }

  try {
    const supabase = createRequestSupabaseClient();
    const { data, error } = await supabase
      .from("events")
      .select(EVENT_SELECT)
      .eq("id", id)
      .neq("status", "draft")
      .maybeSingle();

    if (error) {
      return fail("DATABASE_ERROR", error.message, 500);
    }
    if (!data) {
      return fail("NOT_FOUND", "Event not found.", 404);
    }

    return ok(mapEvent(data as unknown as EventRow));
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
