import type { NextRequest } from "next/server";
import { fail, handleUnexpectedError, ok } from "@/lib/http";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

export async function PUT(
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

    const { data: event, error: eventError } = await auth.supabase
      .from("events")
      .select("id")
      .eq("id", id)
      .neq("status", "draft")
      .maybeSingle();

    if (eventError) {
      return fail("DATABASE_ERROR", eventError.message, 500);
    }
    if (!event) {
      return fail("NOT_FOUND", "Event not found.", 404);
    }

    const { error } = await auth.supabase
      .from("saved_events")
      .upsert(
        { user_id: auth.user.id, event_id: id },
        { onConflict: "user_id,event_id", ignoreDuplicates: true }
      );

    if (error) {
      return fail("DATABASE_ERROR", error.message, 500);
    }

    return ok({ saved: true });
  } catch (error) {
    return handleUnexpectedError(error);
  }
}

export async function DELETE(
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

    const { error } = await auth.supabase
      .from("saved_events")
      .delete()
      .eq("user_id", auth.user.id)
      .eq("event_id", id);

    if (error) {
      return fail("DATABASE_ERROR", error.message, 500);
    }

    return ok({ saved: false });
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
