import type { ApiResponse } from "../../../../lib/contracts";
import { detectPosterType, MAX_POSTER_BYTES, POSTER_SIZE_MESSAGE, POSTER_TYPE_MESSAGE } from "../../../../lib/poster/image";
import { PosterReaderUnavailableError, readPoster, type PosterReading } from "../../../../lib/poster/provider";

/** Room for the multipart wrapper around a poster of the maximum size. */
const MAX_REQUEST_BYTES = MAX_POSTER_BYTES + 100 * 1024;

function failure(status: number, code: string, message: string) {
  return Response.json({ data: null, error: { code, message } } satisfies ApiResponse<PosterReading>, { status });
}

export async function POST(request: Request) {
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
