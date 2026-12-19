import type { ApiResponse } from "../../../../lib/contracts";
import { isPrayerName, parseJakimPrayerTime, PRAYER_ZONE, startTimeAfterPrayer, type PrayerStartTime } from "../../../../lib/poster/prayer";
import { cleanDate } from "../../../../lib/poster/suggestion";

const JAKIM_URL = `https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat&period=duration&zone=${PRAYER_ZONE}`;
const JAKIM_TIMEOUT_MS = 8_000;

function failure(status: number, code: string, message: string) {
  return Response.json({ data: null, error: { code, message } } satisfies ApiResponse<PrayerStartTime>, { status });
}

/** GET ?date=YYYY-MM-DD&prayer=maghrib: JAKIM's time for that prayer, and the event start after it. */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const date = cleanDate(query.get("date"));
  const prayer = query.get("prayer");
  if (!date || !isPrayerName(prayer)) return failure(400, "INVALID_REQUEST", "Send a valid date and prayer.");

  try {
    const response = await fetch(JAKIM_URL, {
      method: "POST",
      body: new URLSearchParams({ datestart: date, dateend: date }),
      cache: "no-store",
      signal: AbortSignal.timeout(JAKIM_TIMEOUT_MS),
    });
    const prayerTime = response.ok ? parseJakimPrayerTime(await response.json(), date, prayer) : null;
    const startTime = prayerTime && startTimeAfterPrayer(prayerTime);
    if (prayerTime && startTime) {
      return Response.json({ data: { prayer, prayerTime, startTime }, error: null } satisfies ApiResponse<PrayerStartTime>);
    }
    console.error("JAKIM returned no usable prayer time", { status: response.status, date, prayer });
  } catch (error) {
    console.error("JAKIM prayer time request failed", error);
  }
  return failure(503, "PRAYER_TIME_UNAVAILABLE", "JAKIM prayer times are unavailable. Type the start time instead.");
}
