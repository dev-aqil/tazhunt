"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { EventAction, TazkirahEvent } from "../../lib/contracts";
import { DEMO_ORG, StoreError, USE_API, listOrganizerEvents, resetDemoData, runAction } from "../../lib/organizer/store";
import { Icon, StatusBadge, dateParts } from "./ui";

type Tab = "upcoming" | "drafts" | "closed";

const DONE_MESSAGES: Record<string, string> = {
  published: "Event published. Students can now find it.",
  draft: "Draft saved. Students can't see it until you publish.",
  updated: "Changes saved.",
  changed: "Changes saved. Please confirm the event again so students know it's still on.",
};

export default function OrganizerDashboard() {
  const [events, setEvents] = useState<TazkirahEvent[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("upcoming");
  const [toast, setToast] = useState<{ text: string; kind: "ok" | "error" } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<TazkirahEvent | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const refresh = useCallback(async () => {
    try {
      setEvents(await listOrganizerEvents());
      setLoadError(null);
    } catch (e) {
      setLoadError(e instanceof StoreError ? e.message : "Couldn't load your events. Check your connection and try again.");
    }
  }, []);

  useEffect(() => {
    refresh();
    const done = new URLSearchParams(window.location.search).get("done");
    if (done && DONE_MESSAGES[done]) {
      setToast({ text: DONE_MESSAGES[done], kind: "ok" });
      window.history.replaceState(null, "", "/organizer");
    }
    // Re-fetch when the organizer comes back to the tab (contract §12.4).
    const onFocus = () => refresh();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  useEffect(() => {
    if (!toast) return;
    // Older users read more slowly: success stays 12s, errors stay until dismissed.
    if (toast.kind === "error") return;
    const t = setTimeout(() => setToast(null), 12000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (cancelTarget && !d.open) d.showModal();
    if (!cancelTarget && d.open) d.close();
  }, [cancelTarget]);

  async function act(event: TazkirahEvent, action: EventAction) {
    setBusyId(event.id);
    try {
      await runAction(event.id, action);
      await refresh();
      const msg = {
        publish: `"${event.title}" is published. Students can now find it.`,
        confirm: `"${event.title}" is confirmed. Students will see it's still on.`,
        cancel: `"${event.title}" is cancelled. Students will see it as cancelled.`,
      }[action];
      setToast({ text: msg, kind: "ok" });
    } catch (e) {
      setToast({ text: e instanceof StoreError ? e.message : "Something went wrong. Please try again.", kind: "error" });
    } finally {
      setBusyId(null);
      setCancelTarget(null);
    }
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const sorted = [...(events ?? [])].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const isPast = (e: TazkirahEvent) => Date.parse(e.endsAt ?? e.startsAt) < startOfToday.getTime();
  const groups: Record<Tab, TazkirahEvent[]> = {
    upcoming: sorted.filter((e) => ["published", "confirmed", "changed"].includes(e.status) && !isPast(e)),
    drafts: sorted.filter((e) => e.status === "draft"),
    closed: sorted.filter((e) => e.status === "cancelled" || e.status === "completed" || (e.status !== "draft" && isPast(e))),
  };
  const needConfirm = groups.upcoming.filter((e) => e.status !== "confirmed").length;
  const org = events?.[0]?.organization ?? DEMO_ORG;
  const list = groups[tab];

  return (
    <>
      {!USE_API && (
        <p className="org-demo-note">
          <Icon name="alert" size={18} />
          <span>Demo data: these events are examples, saved in this browser only.</span>
          <button type="button" className="org-link-btn" onClick={() => { resetDemoData(); refresh(); setToast({ text: "Demo data reset.", kind: "ok" }); }}>
            Reset demo
          </button>
        </p>
      )}

      <section className="org-hero" aria-labelledby="org-name">
        <div className="org-hero__photo" aria-hidden="true">
          <svg viewBox="0 0 64 64" width="56" height="56"><path d="M32 8c-8 6-14 11-14 19h28c0-8-6-13-14-19z M14 30h36v24H14z M28 42h8v12h-8z M8 22v32 M56 22v32" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" /></svg>
        </div>
        <div className="org-hero__text">
          <p className="org-eyebrow">Mosque dashboard</p>
          <h1 id="org-name">{org.name}</h1>
          {org.verified ? (
            <p className="org-verified"><Icon name="shield" size={18} /> Verified organizer</p>
          ) : (
            <p className="org-verified org-verified--pending"><Icon name="clock" size={18} /> Verification pending</p>
          )}
        </div>
        <Link href="/organizer/events/new" className="org-btn org-btn--primary org-btn--lg">
          <Icon name="plus" size={22} /> Add event
        </Link>
      </section>

      {needConfirm > 0 && (
        <p className="org-callout" role="status">
          <Icon name="clock" size={20} />
          <span><strong>{needConfirm} event{needConfirm > 1 ? "s" : ""} need{needConfirm > 1 ? "" : "s"} confirming.</strong> Confirm a day or a few hours before so students know it&apos;s still on.</span>
        </p>
      )}

      <div className="org-tabs" role="tablist" aria-label="Event lists">
        {([
          ["upcoming", "Upcoming"],
          ["drafts", "Drafts"],
          ["closed", "Past & cancelled"],
        ] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} aria-controls="org-list" className="org-tab" onClick={() => setTab(id)}>
            {label} <span className="org-tab__count">{groups[id].length}</span>
          </button>
        ))}
      </div>

      <section id="org-list" role="tabpanel" aria-live="polite">
        {loadError && (
          <div className="org-empty">
            <p>{loadError}</p>
            <button type="button" className="org-btn org-btn--secondary" onClick={refresh}><Icon name="refresh" /> Try again</button>
          </div>
        )}
        {!loadError && events === null && <p className="org-empty">Loading your events…</p>}
        {!loadError && events !== null && list.length === 0 && (
          <div className="org-empty">
            <p>{tab === "upcoming" ? "No upcoming events yet." : tab === "drafts" ? "No drafts." : "Nothing here yet."}</p>
            {tab !== "closed" && <Link href="/organizer/events/new" className="org-btn org-btn--secondary"><Icon name="plus" /> Add an event</Link>}
          </div>
        )}
        <ul className="org-list">
          {list.map((e) => {
            const p = dateParts(e.startsAt);
            const busy = busyId === e.id;
            const listed = ["published", "confirmed", "changed"].includes(e.status) && !isPast(e);
            return (
              <li key={e.id} className={`org-card${e.status === "cancelled" ? " org-card--cancelled" : ""}`}>
                <div className="org-date" aria-hidden="true">
                  <span>{p.weekday}</span>
                  <strong>{p.day}</strong>
                  <span>{p.month}</span>
                </div>
                <div className="org-card__body">
                  <p className="org-meta"><Icon name="clock" size={16} /> <span className="sr-only">{p.weekday} {p.day} {p.month}, </span>{p.time}</p>
                  <h2 className="org-card__title">{e.title}</h2>
                  {e.speaker && <p className="org-meta"><Icon name="user" size={16} /> {e.speaker}</p>}
                  <p className="org-meta"><Icon name="pin" size={16} /> {e.venue.name}</p>
                  <div className="org-card__status"><StatusBadge event={e} /></div>
                </div>
                <div className="org-card__actions">
                  {e.status === "draft" && (
                    <button type="button" className="org-btn org-btn--primary" disabled={busy} onClick={() => act(e, "publish")}>
                      <Icon name="send" /> {busy ? "Publishing…" : "Publish"}
                    </button>
                  )}
                  {listed && e.status !== "confirmed" && (
                    <button type="button" className="org-btn org-btn--primary" disabled={busy} onClick={() => act(e, "confirm")}>
                      <Icon name="check" /> {busy ? "Confirming…" : "Confirm event"}
                    </button>
                  )}
                  {listed && e.status === "confirmed" && (
                    <button type="button" className="org-btn org-btn--secondary" disabled={busy} onClick={() => act(e, "confirm")}>
                      <Icon name="refresh" /> {busy ? "Confirming…" : "Confirm it's still on"}
                    </button>
                  )}
                  {(e.status === "draft" || listed) && (
                    <Link href={`/organizer/events/${e.id}/edit`} className="org-btn org-btn--secondary"><Icon name="edit" /> Edit</Link>
                  )}
                  {listed && (
                    <button type="button" className="org-btn org-btn--danger-ghost" disabled={busy} onClick={() => setCancelTarget(e)}>
                      <Icon name="x" /> Cancel event
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <dialog ref={dialogRef} className="org-dialog" aria-labelledby="cancel-title" onClose={() => setCancelTarget(null)}>
        {cancelTarget && (
          <>
            <h2 id="cancel-title">Cancel &ldquo;{cancelTarget.title}&rdquo;?</h2>
            <p>Students who saved it will see it as <strong>Cancelled</strong>. You can&apos;t undo this.</p>
            <div className="org-dialog__actions">
              <button type="button" className="org-btn org-btn--secondary" onClick={() => setCancelTarget(null)} autoFocus>Keep event</button>
              <button type="button" className="org-btn org-btn--danger" disabled={busyId === cancelTarget.id} onClick={() => act(cancelTarget, "cancel")}>
                {busyId === cancelTarget.id ? "Cancelling…" : "Yes, cancel event"}
              </button>
            </div>
          </>
        )}
      </dialog>

      <div className="org-toast-region" aria-live="polite" role="status">
        {toast && (
          <div className={`org-toast org-toast--${toast.kind}`}>
            <Icon name={toast.kind === "ok" ? "checkCircle" : "alert"} />
            <span>{toast.text}</span>
            <button type="button" className="org-icon-btn" aria-label="Dismiss" onClick={() => setToast(null)}><Icon name="x" size={18} /></button>
          </div>
        )}
      </div>
    </>
  );
}
