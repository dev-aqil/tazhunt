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
  isUuid,
  resolveNextStatus,
  validateEventAction,
} from "@/lib/validation";

export async function POST(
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

    const parsed = validateEventAction(body);
    if (parsed.ok === false) {
      return fail("INVALID_INPUT", parsed.message, 400);
    }
    const action = parsed.value;

    const { data: existing, error: fetchError } = await auth.supabase
      .from("events")
      .select("id, organization_id, status, updated_at")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) {
      return fail("DATABASE_ERROR", fetchError.message, 500);
    }
    if (!existing) {
      return fail("NOT_FOUND", "Event not found.", 404);
    }
    if (!orgIds.includes(existing.organization_id as string)) {
      return fail("FORBIDDEN", "You do not have permission to update this event.", 403);
    }

    const transition = resolveNextStatus(existing.status as EventStatus, action);
    if (transition.ok === false) {
      return fail("INVALID_STATUS_TRANSITION", transition.message, 409);
    }

    const { data: applied, error: actionError } = await auth.supabase.rpc(
      "apply_event_action",
      {
        target_event_id: id,
        requested_action: action,
        expected_updated_at: existing.updated_at,
      }
    );
    if (actionError) {
      if (actionError.code === "42501") {
        return fail("FORBIDDEN", "You do not have permission to update this event.", 403);
      }
      return fail("DATABASE_ERROR", actionError.message, 500);
    }
    if (!applied) {
      return fail("EVENT_CONFLICT", "Event changed. Refresh and try again.", 409);
    }

    const { data, error } = await auth.supabase
      .from("events")
      .select(EVENT_SELECT)
      .eq("id", id)
      .single();

    if (error) {
      return fail("DATABASE_ERROR", error.message, 500);
    }

    return ok(mapEvent(data as unknown as EventRow));
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
