import type { ApiResponse } from "../../../../lib/contracts";
import { mapQueries, toMapPlaces, type MapPlace } from "../../../../lib/poster/venue";

const MAP_SEARCH_URL = "https://nominatim.openstreetmap.org/search";
const SEARCH_TIMEOUT_MS = 8_000;
const MIN_QUERY = 3;
const MAX_QUERY = 500;
const MAX_PLACES = 3;
/** OpenStreetMap allows one search a second. */
const SEARCH_GAP_MS = 1_000;
/** Repeated searches are answered from the cache, as OpenStreetMap asks. */
const CACHE_SECONDS = 24 * 60 * 60;

function failure(status: number, code: string, message: string) {
  return Response.json({ data: null, error: { code, message } } satisfies ApiResponse<MapPlace[]>, { status });
}

async function searchMap(query: string): Promise<MapPlace[]> {
  const search = new URLSearchParams({ q: query, format: "jsonv2", limit: String(MAX_PLACES), countrycodes: "my" });
  const response = await fetch(`${MAP_SEARCH_URL}?${search}`, {
    headers: { "User-Agent": "event-map-search/0.1" },
    next: { revalidate: CACHE_SECONDS },
    signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Map search returned status ${response.status}.`);
  return toMapPlaces(await response.json());
}

/** GET ?q=venue and area: places in Malaysia that fit, best first. The list is empty when nothing is found. */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < MIN_QUERY || query.length > MAX_QUERY) return failure(400, "INVALID_REQUEST", "Send a venue to look for.");

  try {
    let places: MapPlace[] = [];
    for (const [index, text] of mapQueries(query).entries()) {
      if (index > 0) await new Promise((resolve) => setTimeout(resolve, SEARCH_GAP_MS));
      places = await searchMap(text);
      if (places.length > 0) break;
    }
    return Response.json({ data: places, error: null } satisfies ApiResponse<MapPlace[]>);
  } catch (error) {
    console.error("Map search failed", error);
    return failure(503, "MAP_UNAVAILABLE", "The map search is unavailable. Try again.");
  }
}
