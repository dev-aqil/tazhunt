import type { PosterSuggestion } from "../contracts";
import type { PosterType } from "./image";
import { readWithIlmu } from "./ilmu";
import { prayerFromTimeText, type PrayerName } from "./prayer";
import { cleanText, MAX_SHORT_TEXT, resolvePrintedDate, toPosterSuggestion } from "./suggestion";

export interface PosterImage {
  bytes: Uint8Array;
  type: PosterType;
}

/** The shared suggestion, plus the prayer when the poster says "after <prayer>" instead of a clock time. */
export interface PosterReading extends PosterSuggestion {
  afterPrayer: PrayerName | null;
  /** Hall, street and area, for checking that the chosen venue is the right place. */
  venueAddress: string | null;
  /** The poster shows no year, so the next upcoming date was used. */
  isYearAssumed: boolean;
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
  dateText: "Jumaat, 22 Januari 2027",
  day: 22,
  month: 1,
  year: 2027,
  time: null,
  timeText: "Selepas Maghrib",
  venueName: "Masjid Sultan Haji Ahmad Shah (demo)",
  venueAddress: "Jalan Gombak, Kuala Lumpur",
  description: "Kuliah Maghrib bersama Ustaz Mirza bin Ahmad. (demo)",
};

/** Checks raw AI output. The organizer still reviews everything before saving. */
function toPosterReading(raw: unknown): PosterReading {
  const fields = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const { date, isYearAssumed } = resolvePrintedDate(fields, malaysiaToday());
  // A clock time must really be printed. It always wins over the prayer rule.
  const hasPrintedTime = typeof fields.timeText === "string" && /\d/.test(fields.timeText);
  const suggestion = toPosterSuggestion({ ...fields, date, time: hasPrintedTime ? fields.time : null });
  const venueAddress = cleanText(fields.venueAddress, MAX_SHORT_TEXT);
  return { ...suggestion, venueAddress, isYearAssumed, afterPrayer: suggestion.time ? null : prayerFromTimeText(fields.timeText) };
}

const malaysiaToday = () => new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** Reads a poster with ILMU, or returns the labelled sample when POSTER_AI_MODE=demo. */
export async function readPoster(image: PosterImage): Promise<PosterExtraction> {
  if (process.env.POSTER_AI_MODE === "demo") {
    return { source: "demo", suggestion: toPosterReading(DEMO_RESULT) };
  }
  const apiKey = process.env.POSTER_AI_API_KEY;
  if (!apiKey) throw new PosterReaderUnavailableError("POSTER_AI_API_KEY is not set.");
  return { source: "ai", suggestion: toPosterReading(await readWithIlmu(image, apiKey)) };
}
