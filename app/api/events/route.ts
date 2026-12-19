import type { NextRequest } from "next/server";
import type { EventListItem } from "@/lib/contracts";
import { EVENT_SELECT, mapEvent, type EventRow } from "@/lib/event-service";
import { fail, handleUnexpectedError, ok } from "@/lib/http";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { haversineKm, parseEventsQuery, toMalaysiaDate } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const parsed = parseEventsQuery(request.nextUrl.searchParams);
  if (parsed.ok === false) {
    return fail("INVALID_QUERY", parsed.message, 400);
  }
  const { lat, lng, radiusKm, q, date } = parsed.value;

  try {
    const supabase = createRequestSupabaseClient();
    const { data, error } = await supabase
      .from("events")
      .select(EVENT_SELECT)
      .in("status", ["published", "confirmed", "changed"])
      .gte("starts_at", new Date().toISOString())
      .order("starts_at", { ascending: true });

    if (error) {
      return fail("DATABASE_ERROR", error.message, 500);
    }

    const qLower = q?.toLowerCase() ?? null;
    const items: EventListItem[] = [];

    for (const row of (data ?? []) as unknown as EventRow[]) {
      const event = mapEvent(row);

      if (date && toMalaysiaDate(event.startsAt) !== date) {
        continue;
      }

      if (qLower) {
        const haystack = [
          event.title,
          event.speaker ?? "",
          event.topic ?? "",
          event.description ?? "",
          event.venue.name,
          event.organization.name,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(qLower)) continue;
      }

      const distanceKm =
        lat !== null && lng !== null
          ? haversineKm(lat, lng, event.venue.latitude, event.venue.longitude)
          : null;

      if (radiusKm !== null && (distanceKm === null || distanceKm > radiusKm)) {
        continue;
      }

      items.push({ ...event, distanceKm });
    }

    return ok(items);
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
