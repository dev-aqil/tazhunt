import type { ApiResponse } from "../contracts";
import type { PrayerName, PrayerStartTime } from "./prayer";
import type { PosterReading } from "./provider";
import type { MapPlace } from "./venue";

const READ_TIMEOUT_MS = 30_000;

export type PosterReadResult =
  | { kind: "read"; suggestion: PosterReading; isDemo: boolean }
  | { kind: "rejected"; message: string }
  | { kind: "unavailable" }
  | { kind: "stopped" };

/** Sends a poster to the API. `signal` lets the organizer stop waiting and type instead. */
export async function requestPosterReading(poster: File, signal: AbortSignal): Promise<PosterReadResult> {
  const body = new FormData();
  body.append("poster", poster);
  try {
    const response = await fetch("/api/poster/extract", {
      method: "POST",
      body,
      signal: AbortSignal.any([signal, AbortSignal.timeout(READ_TIMEOUT_MS)]),
    });
    const result = (await response.json()) as ApiResponse<PosterReading>;
    if (signal.aborted) return { kind: "stopped" };
    if (result.data) {
      return { kind: "read", suggestion: result.data, isDemo: response.headers.get("X-Poster-Source") === "demo" };
    }
    return response.status === 400 && result.error
      ? { kind: "rejected", message: result.error.message }
      : { kind: "unavailable" };
  } catch {
    return signal.aborted ? { kind: "stopped" } : { kind: "unavailable" };
  }
}

/** Returns null when JAKIM's prayer times cannot be read. */
export async function requestPrayerStartTime(date: string, prayer: PrayerName, signal: AbortSignal): Promise<PrayerStartTime | null> {
  try {
    const response = await fetch(`/api/poster/prayer-time?${new URLSearchParams({ date, prayer })}`, { signal });
    return ((await response.json()) as ApiResponse<PrayerStartTime>).data;
  } catch {
    return null;
  }
}

/** Returns null when the map cannot be searched, and an empty list when nothing is found. */
export async function requestMapPlaces(text: string, signal: AbortSignal): Promise<MapPlace[] | null> {
  try {
    const response = await fetch(`/api/poster/locate?${new URLSearchParams({ q: text })}`, { signal });
    return ((await response.json()) as ApiResponse<MapPlace[]>).data;
  } catch {
    return null;
  }
}
