import { useEffect, useState } from "react";
import { requestPrayerStartTime } from "../../lib/poster/client";
import type { PrayerName, PrayerStartTime } from "../../lib/poster/prayer";

interface Lookup {
  date: string;
  prayer: PrayerName;
  /** null when JAKIM's times could not be read. */
  result: PrayerStartTime | null;
}

/** Looks up the start time after a prayer. Pass null to turn it off. Returns undefined while waiting. */
export function usePrayerStartTime(prayer: PrayerName | null, date: string): PrayerStartTime | null | undefined {
  const [lookup, setLookup] = useState<Lookup | null>(null);

  useEffect(() => {
    if (!prayer || !date) return;
    const controller = new AbortController();
    requestPrayerStartTime(date, prayer, controller.signal).then((result) => {
      if (!controller.signal.aborted) setLookup({ date, prayer, result });
    });
    return () => controller.abort();
  }, [prayer, date]);

  // An answer for an earlier date must never be shown for the current one.
  return lookup?.date === date && lookup.prayer === prayer ? lookup.result : undefined;
}
