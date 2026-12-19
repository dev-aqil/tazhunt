"use client";

import { useState } from "react";
import { PosterImport } from "../../components/poster/PosterImport";
import type { Venue } from "../../lib/contracts";
import type { PosterEvent } from "../../lib/poster/form";
import type { ChosenVenue } from "../../lib/poster/venue";

/** Temporary page for reviewing issue #6. Remove it once the organizer dashboard (#5) uses PosterImport. */
const DEMO_VENUES: Venue[] = [
  { id: "demo-shas", name: "[DEMO] Masjid Sultan Haji Ahmad Shah (SHAS)", address: "Jalan Gombak, 53100 Kuala Lumpur", latitude: 3.2508, longitude: 101.7346, photoUrl: null },
  { id: "demo-hidayah", name: "[DEMO] Surau Al-Hidayah Taman Melati", address: "Jalan Taman Melati 1, 53100 Kuala Lumpur", latitude: 3.2204, longitude: 101.7219, photoUrl: null },
  { id: "demo-muttaqin", name: "[DEMO] Masjid Al-Muttaqin Wangsa Melawati", address: "Jalan Wangsa Melawati 1, 53300 Kuala Lumpur", latitude: 3.2145, longitude: 101.7418, photoUrl: null },
  { id: "demo-dewan", name: "[DEMO] Dewan Kuliah Utama (Campus Hall)", address: "Kampus Gombak, 53100 Kuala Lumpur", latitude: 3.2535, longitude: 101.7372, photoUrl: null },
];

export default function PosterPreviewPage() {
  const [draft, setDraft] = useState<{ event: PosterEvent; venue: ChosenVenue } | null>(null);
  return (
    <main style={{ padding: "24px max(16px, calc(50% - 430px))", minHeight: "100dvh", background: "var(--ivory)" }}>
      <h1 style={{ margin: "0 0 4px", fontSize: 28 }}>Create event</h1>
      <p style={{ margin: "0 0 20px", color: "var(--muted)" }}>Preview page with demo venues. Nothing is saved.</p>
      {draft ? (
        <>
          <h2>Draft ready to send</h2>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{JSON.stringify(draft, null, 2)}</pre>
          <button type="button" style={{ minHeight: 48, padding: "0 20px" }} onClick={() => setDraft(null)}>Start again</button>
        </>
      ) : (
        <PosterImport venues={DEMO_VENUES} onSaveDraft={async (event, venue) => setDraft({ event, venue })} />
      )}
    </main>
  );
}
