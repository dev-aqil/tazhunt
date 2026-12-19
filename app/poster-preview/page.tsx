"use client";

import { useState } from "react";
import { PosterImport } from "../../components/poster/PosterImport";
import type { EventInput, Venue } from "../../lib/contracts";

/** Temporary page for reviewing issue #6. Remove it once the organizer dashboard (#5) uses PosterImport. */
const DEMO_VENUES: Venue[] = [
  { id: "demo-as-salam", name: "Masjid As-Salam (demo)", address: "Demo address", latitude: 3.07, longitude: 101.6, photoUrl: null },
  { id: "demo-al-ikhlas", name: "Surau Al-Ikhlas (demo)", address: "Demo address", latitude: 3.06, longitude: 101.61, photoUrl: null },
];

export default function PosterPreviewPage() {
  const [draft, setDraft] = useState<EventInput | null>(null);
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
        <PosterImport venues={DEMO_VENUES} onSaveDraft={async (event) => setDraft(event)} />
      )}
    </main>
  );
}
