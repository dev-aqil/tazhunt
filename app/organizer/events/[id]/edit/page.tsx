"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { TazkirahEvent } from "../../../../../lib/contracts";
import { StoreError, getOrganizerEvent } from "../../../../../lib/organizer/store";
import EventForm from "../../../EventForm";
import { errorText, useLang } from "../../../i18n";

export default function EditEventPage() {
  const { t } = useLang();
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<TazkirahEvent | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getOrganizerEvent(id)
      .then(setEvent)
      .catch((e) => setError(e instanceof StoreError ? e.code : "unknown"));
  }, [id]);

  if (error) {
    return (
      <div className="org-empty">
        <p>{error === "not_found" ? errorText(t, error) : t.errLoadEvent}</p>
        <Link href="/organizer" className="org-btn org-btn--secondary">{t.backToDashboard}</Link>
      </div>
    );
  }
  if (!event) return <p className="org-empty">{t.loadingEvent}</p>;
  if (event.status === "cancelled" || event.status === "completed") {
    return (
      <div className="org-empty">
        <p>{t.cantEdit}</p>
        <Link href="/organizer" className="org-btn org-btn--secondary">{t.backToDashboard}</Link>
      </div>
    );
  }
  return <EventForm existing={event} />;
}
