import type { NextRequest } from "next/server";
import type { EventStatus } from "@/lib/contracts";
import {
  EVENT_SELECT,
  getOrganizerOrgIds,
  mapEvent,
  type EventRow,
} from "@/lib/event-service";
import { fail, handleUnexpectedError, ok } from "@/lib/http";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import {
  hasSignificantChange,
  isUuid,
  validateEventPatch,
} from "@/lib/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isUuid(id)) {
    return fail("INVALID_ID", "Event id must be a valid UUID.", 400);
  }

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

    const parsed = validateEventPatch(body);
    if (parsed.ok === false) {
      return fail("INVALID_INPUT", parsed.message, 400);
    }
    const patch = parsed.value;

    const { data: existing, error: fetchError } = await auth.supabase
      .from("events")
      .select("id, organization_id, status, starts_at, ends_at")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) {
      return fail("DATABASE_ERROR", fetchError.message, 500);
    }
    if (!existing) {
      return fail("NOT_FOUND", "Event not found.", 404);
    }
    if (!orgIds.includes(existing.organization_id as string)) {
      return fail("FORBIDDEN", "You do not have permission to edit this event.", 403);
    }

    const nextStartsAt = patch.startsAt ?? (existing.starts_at as string);
    const nextEndsAt =
      "endsAt" in patch ? patch.endsAt : (existing.ends_at as string | null);
    if (nextEndsAt && Date.parse(nextEndsAt) <= Date.parse(nextStartsAt)) {
      return fail("INVALID_INPUT", "endsAt must be after startsAt.", 400);
    }

    if (patch.venueId) {
      const { data: venue, error: venueError } = await auth.supabase
        .from("venues")
        .select("id")
        .eq("id", patch.venueId)
        .maybeSingle();
      if (venueError) {
        return fail("DATABASE_ERROR", venueError.message, 500);
      }
      if (!venue) {
        return fail("VENUE_NOT_FOUND", "Selected venue does not exist.", 404);
      }
    }

    const updates: Record<string, unknown> = {};
    if ("title" in patch) updates.title = patch.title;
    if ("speaker" in patch) updates.speaker = patch.speaker;
    if ("topic" in patch) updates.topic = patch.topic;
    if ("description" in patch) updates.description = patch.description;
    if ("startsAt" in patch) updates.starts_at = patch.startsAt;
    if ("endsAt" in patch) updates.ends_at = patch.endsAt;
    if ("venueId" in patch) updates.venue_id = patch.venueId;
    if ("posterUrl" in patch) updates.poster_url = patch.posterUrl;

    // context.md §12.2: significant edits move published/confirmed -> changed.
    // Cancelled events always stay cancelled.
    const currentStatus = existing.status as EventStatus;
    if (
      (currentStatus === "published" || currentStatus === "confirmed") &&
      hasSignificantChange(patch)
    ) {
      updates.status = "changed";
    }

    const { data, error } = await auth.supabase
      .from("events")
      .update(updates)
      .eq("id", id)
      .select(EVENT_SELECT)
      .single();

    if (error) {
      return fail("DATABASE_ERROR", error.message, 500);
    }

    return ok(mapEvent(data as unknown as EventRow));
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
