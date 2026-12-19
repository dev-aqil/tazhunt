import type { PosterSuggestion } from "../contracts";
import type { PosterType } from "./image";
import { prayerFromTimeText, type PrayerName } from "./prayer";
import { toPosterSuggestion } from "./suggestion";

export interface PosterImage {
  bytes: Uint8Array;
  type: PosterType;
}

/** The shared suggestion, plus the prayer when the poster says "after <prayer>" instead of a clock time. */
export interface PosterReading extends PosterSuggestion {
  afterPrayer: PrayerName | null;
}

export interface PosterExtraction {
  source: "ai" | "demo";
  suggestion: PosterReading;
}

export class PosterReaderUnavailableError extends Error {}

/** Fixed sample used only with POSTER_AI_MODE=demo. It ignores the image. */
const DEMO_RESULT = {
  title: "Kuliah Maghrib (demo)",
  speaker: "Ustaz Mirza bin Ahmad",
  date: "2027-01-22",
  time: null,
  timeText: "Selepas Maghrib",
  venueName: "Masjid As-Salam (demo)",
  description: null,
};

/** `timeText` is the time exactly as printed. A clock time on the poster always wins over the prayer rule. */
function toPosterReading(raw: { timeText?: unknown }): PosterReading {
  const suggestion = toPosterSuggestion(raw);
  return { ...suggestion, afterPrayer: suggestion.time ? null : prayerFromTimeText(raw.timeText) };
}

/**
 * Reads a poster. The vision provider is not chosen yet, so without demo mode this reports
 * that it is unavailable and the organizer types the details. Add the real call here, pass its
 * output (including timeText) through toPosterReading, and return source "ai".
 */
export async function readPoster(_image: PosterImage): Promise<PosterExtraction> {
  if (process.env.POSTER_AI_MODE === "demo") {
    return { source: "demo", suggestion: toPosterReading(DEMO_RESULT) };
  }
  throw new PosterReaderUnavailableError("No poster-reading provider is configured.");
}
