import type { NextRequest } from "next/server";
import {
  EVENT_SELECT,
  getOrganizerOrgIds,
  mapEvent,
  type EventRow,
} from "@/lib/event-service";
import { fail, handleUnexpectedError, ok } from "@/lib/http";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { validateEventInput } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuthenticatedUser(request);
    if ("error" in auth) {
      return fail("UNAUTHORIZED", "Authentication required.", 401);
    }

    const orgIds = await getOrganizerOrgIds(auth.supabase, auth.user.id);
    if (orgIds.length === 0) {
      return fail("FORBIDDEN", "Account is not assigned to an organizer organization.", 403);
    }

    const { data, error } = await auth.supabase
      .from("events")
      .select(EVENT_SELECT)
      .in("organization_id", orgIds)
      .order("starts_at", { ascending: true });

    if (error) {
      return fail("DATABASE_ERROR", error.message, 500);
    }

    return ok(((data ?? []) as unknown as EventRow[]).map(mapEvent));
  } catch (error) {
    return handleUnexpectedError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuthenticatedUser(request);
    if ("error" in auth) {
      return fail("UNAUTHORIZED", "Authentication required.", 401);
    }

    const orgIds = await getOrganizerOrgIds(auth.supabase, auth.user.id);
    if (orgIds.length === 0) {
      return fail("FORBIDDEN", "Account is not assigned to an organizer organization.", 403);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return fail("INVALID_JSON", "Request body must be valid JSON.", 400);
    }

    const parsed = validateEventInput(body);
    if (parsed.ok === false) {
      return fail("INVALID_INPUT", parsed.message, 400);
    }

    // Derive organization_id strictly from authenticated membership (never trust client input).
    const organizationId = orgIds[0];
    const input = parsed.value;

    const { data: venue, error: venueError } = await auth.supabase
      .from("venues")
      .select("id")
      .eq("id", input.venueId)
      .maybeSingle();

    if (venueError) {
      return fail("DATABASE_ERROR", venueError.message, 500);
    }
    if (!venue) {
      return fail("VENUE_NOT_FOUND", "Selected venue does not exist.", 404);
    }

    const { data, error } = await auth.supabase
      .from("events")
      .insert({
        organization_id: organizationId,
        venue_id: input.venueId,
        title: input.title,
        speaker: input.speaker,
        topic: input.topic,
        description: input.description,
        starts_at: input.startsAt,
        ends_at: input.endsAt,
        poster_url: input.posterUrl,
        status: "draft",
      })
      .select(EVENT_SELECT)
      .single();

    if (error) {
      return fail("DATABASE_ERROR", error.message, 500);
    }

    return ok(mapEvent(data as unknown as EventRow), 201);
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
