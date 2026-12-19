import type { NextRequest } from "next/server";
import { getOrganizerOrgIds } from "../../../../lib/event-service";
import { requireAuthenticatedUser } from "../../../../lib/supabase/server";
import type { ApiResponse } from "../../../../lib/contracts";
import { detectPosterType, MAX_POSTER_BYTES, POSTER_SIZE_MESSAGE, POSTER_TYPE_MESSAGE } from "../../../../lib/poster/image";
import { PosterReaderUnavailableError, readPoster, type PosterReading } from "../../../../lib/poster/provider";

/** Room for the multipart wrapper around a poster of the maximum size. */
const MAX_REQUEST_BYTES = MAX_POSTER_BYTES + 100 * 1024;

function failure(status: number, code: string, message: string) {
  return Response.json({ data: null, error: { code, message } } satisfies ApiResponse<PosterReading>, { status });
}

// Limits apply per server process, suitable for the single-instance hackathon deployment.
const WINDOW_MS = 60_000;
const MAX_PER_ORGANIZER = 5;
const MAX_TOTAL = 30;
const recentReads: { userId: string; time: number }[] = [];

function reserveRead(userId: string): boolean {
  const now = Date.now();
  while (recentReads.length && recentReads[0].time <= now - WINDOW_MS) recentReads.shift();
  if (recentReads.length >= MAX_TOTAL || recentReads.filter((read) => read.userId === userId).length >= MAX_PER_ORGANIZER) return false;
  recentReads.push({ userId, time: now });
  return true;
}

export async function POST(request: NextRequest) {
  let organizerId: string | null = null;
  if (process.env.POSTER_AI_MODE !== "demo" && process.env.POSTER_AI_API_KEY) {
    try {
      const auth = await requireAuthenticatedUser(request);
      if ("error" in auth) return failure(401, "UNAUTHORIZED", "Sign in as an organizer to read posters.");
      if (!(await getOrganizerOrgIds(auth.supabase, auth.user.id)).length) {
        return failure(403, "FORBIDDEN", "Only organizers can read posters.");
      }
      organizerId = auth.user.id;
    } catch {
      return failure(503, "POSTER_AI_UNAVAILABLE", "Poster reading is unavailable. Type the details instead.");
    }
  }
  const declaredLength = Number(request.headers.get("content-length"));
  if (!declaredLength) return failure(400, "INVALID_REQUEST", "Send the poster as a form upload.");
  if (declaredLength > MAX_REQUEST_BYTES) return failure(400, "POSTER_TOO_LARGE", POSTER_SIZE_MESSAGE);

  let poster: FormDataEntryValue | null;
  try {
    poster = (await request.formData()).get("poster");
  } catch {
    return failure(400, "INVALID_REQUEST", "Send the poster as a form upload.");
  }
  if (!(poster instanceof File) || poster.size === 0) return failure(400, "POSTER_REQUIRED", "Choose a poster image.");
  if (poster.size > MAX_POSTER_BYTES) return failure(400, "POSTER_TOO_LARGE", POSTER_SIZE_MESSAGE);

  const bytes = new Uint8Array(await poster.arrayBuffer());
  const type = detectPosterType(bytes);
  if (!type) return failure(400, "POSTER_TYPE_UNSUPPORTED", POSTER_TYPE_MESSAGE);

  if (organizerId && !reserveRead(organizerId)) {
    return failure(429, "RATE_LIMITED", "Too many posters have been read. Try again in a minute or type the details.");
  }

  try {
    const { source, suggestion } = await readPoster({ bytes, type });
    return Response.json({ data: suggestion, error: null } satisfies ApiResponse<PosterReading>, {
      headers: { "X-Poster-Source": source, "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof PosterReaderUnavailableError) {
      return failure(503, "POSTER_AI_UNAVAILABLE", "Poster reading is unavailable. Type the details instead.");
    }
    console.error("Poster extraction failed", error);
    return failure(500, "POSTER_READ_FAILED", "We couldn't read this poster. Type the details instead.");
  }
}
