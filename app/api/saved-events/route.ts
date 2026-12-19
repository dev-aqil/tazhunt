import type { NextRequest } from "next/server";
import { EVENT_SELECT, mapEvent, type EventRow } from "@/lib/event-service";
import { fail, handleUnexpectedError, ok } from "@/lib/http";
import { requireAuthenticatedUser } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuthenticatedUser(request);
    if ("error" in auth) {
      return fail("UNAUTHORIZED", "Authentication required.", 401);
    }

    const { data, error } = await auth.supabase
      .from("saved_events")
      .select(`saved_at, event:events!inner (${EVENT_SELECT})`)
      .eq("user_id", auth.user.id)
      .order("saved_at", { ascending: false });

    if (error) {
      return fail("DATABASE_ERROR", error.message, 500);
    }

    const events = (data ?? []).map((row) => {
      const eventData = Array.isArray(row.event) ? row.event[0] : row.event;
      return mapEvent(eventData as unknown as EventRow);
    });

    return ok(events);
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
