"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { TazkirahEvent } from "../../../../../lib/contracts";
import { StoreError, getOrganizerEvent } from "../../../../../lib/organizer/store";
import EventForm from "../../../EventForm";

export default function EditEventPage() {
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<TazkirahEvent | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getOrganizerEvent(id)
      .then(setEvent)
      .catch((e) => setError(e instanceof StoreError ? e.message : "Couldn't load this event."));
  }, [id]);

  if (error) {
    return (
      <div className="org-empty">
        <p>{error}</p>
        <Link href="/organizer" className="org-btn org-btn--secondary">Back to dashboard</Link>
      </div>
    );
  }
  if (!event) return <p className="org-empty">Loading event…</p>;
  if (event.status === "cancelled" || event.status === "completed") {
    return (
      <div className="org-empty">
        <p>This event is {event.status} and can&apos;t be edited.</p>
        <Link href="/organizer" className="org-btn org-btn--secondary">Back to dashboard</Link>
      </div>
    );
  }
  return <EventForm existing={event} />;
}
