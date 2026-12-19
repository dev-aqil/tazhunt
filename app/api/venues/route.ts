import { mapVenue, type VenueRow } from "@/lib/event-service";
import { fail, handleUnexpectedError, ok } from "@/lib/http";
import { createRequestSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = createRequestSupabaseClient();
    const { data, error } = await supabase
      .from("venues")
      .select("id, name, address, latitude, longitude, photo_url")
      .order("name", { ascending: true });

    if (error) {
      return fail("DATABASE_ERROR", error.message, 500);
    }

    return ok(((data ?? []) as VenueRow[]).map(mapVenue));
  } catch (error) {
    return handleUnexpectedError(error);
  }
}
