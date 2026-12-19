"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { EventAction, TazkirahEvent } from "../../lib/contracts";
import { DEMO_ORG, StoreError, USE_API, listOrganizerEvents, resetDemoData, runAction } from "../../lib/organizer/store";
import { errorText, useLang, type Dict } from "./i18n";
import { Icon, StatusBadge, dateParts } from "./ui";
import { useOrganizerOrganizations } from "./OrganizerGate";

type Tab = "upcoming" | "drafts" | "closed";
type Toast = { text: (t: Dict) => string; kind: "ok" | "error" };

const DONE: Record<string, (t: Dict) => string> = {
  published: (t) => t.donePublished,
  draft: (t) => t.doneDraft,
  updated: (t) => t.doneUpdated,
  changed: (t) => t.doneChanged,
};

export default function OrganizerDashboard() {
  const { t } = useLang();
  const organizations = useOrganizerOrganizations();
  const [events, setEvents] = useState<TazkirahEvent[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [tab, setTab] = useState<Tab>("upcoming");
  // Toast text is a function so it re-renders in the new language if the user switches.
  const [toast, setToast] = useState<Toast | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<TazkirahEvent | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const refresh = useCallback(async () => {
    try {
      setEvents(await listOrganizerEvents());
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    refresh();
    const done = new URLSearchParams(window.location.search).get("done");
    if (done && DONE[done]) {
      setToast({ text: DONE[done], kind: "ok" });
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
    const timer = setTimeout(() => setToast(null), 12000);
    return () => clearTimeout(timer);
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
      const msg = { publish: (d: Dict) => d.toastPublished(event.title), confirm: (d: Dict) => d.toastConfirmed(event.title), cancel: (d: Dict) => d.toastCancelled(event.title) }[action];
      setToast({ text: msg, kind: "ok" });
    } catch (e) {
      const code = e instanceof StoreError ? e.code : undefined;
      setToast({ text: (d) => errorText(d, code), kind: "error" });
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
  const org = USE_API ? (organizations.length === 1 ? organizations[0] : null) : DEMO_ORG;
  const list = groups[tab];

  return (
    <>
      {!USE_API && (
        <p className="org-demo-note">
          <Icon name="alert" size={18} />
          <span>{t.demoNote}</span>
          <button type="button" className="org-link-btn" onClick={() => { resetDemoData(); refresh(); setToast({ text: (d) => d.demoReset, kind: "ok" }); }}>
            {t.resetDemo}
          </button>
        </p>
      )}

      <section className="org-hero" aria-labelledby="org-name">
        <div className="org-hero__photo" aria-hidden="true">
          <svg viewBox="0 0 64 64" width="56" height="56"><path d="M32 8c-8 6-14 11-14 19h28c0-8-6-13-14-19z M14 30h36v24H14z M28 42h8v12h-8z M8 22v32 M56 22v32" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" /></svg>
        </div>
        <div className="org-hero__text">
          <p className="org-eyebrow">{t.mosqueDashboard}</p>
          <h1 id="org-name">{org?.name ?? t.organizer}</h1>
          {org && (org.verified ? (
            <p className="org-verified"><Icon name="shield" size={18} /> {t.verified}</p>
          ) : (
            <p className="org-verified org-verified--pending"><Icon name="clock" size={18} /> {t.verificationPending}</p>
          ))}
        </div>
        <Link href="/organizer/events/new" className="org-btn org-btn--primary org-btn--lg">
          <Icon name="plus" size={22} /> {t.addEvent}
        </Link>
      </section>

      <section className="org-stats" aria-label={t.yourEvents}>
        <div className="org-stat">
          <span className="org-stat__label">{t.statUpcoming}</span>
          <strong className="org-stat__value">{events ? groups.upcoming.length : "–"}</strong>
        </div>
        <div className={`org-stat${needConfirm > 0 ? " org-stat--warn" : ""}`}>
          <span className="org-stat__label">{t.statPending}</span>
          <strong className="org-stat__value">{events ? needConfirm : "–"}</strong>
          {events && <span className="org-stat__tag">{needConfirm > 0 ? t.needsAction : t.allConfirmed}</span>}
        </div>
        <div className="org-stat">
          <span className="org-stat__label">{t.statDrafts}</span>
          <strong className="org-stat__value">{events ? groups.drafts.length : "–"}</strong>
        </div>
        <div className="org-stat">
          <span className="org-stat__label">{t.statCancelled}</span>
          <strong className="org-stat__value">{events ? sorted.filter((e) => e.status === "cancelled").length : "–"}</strong>
        </div>
      </section>

      {needConfirm > 0 && (
        <p className="org-callout" role="status">
          <Icon name="clock" size={20} />
          <span><strong>{t.needConfirm(needConfirm)}</strong> {t.needConfirmHint}</span>
        </p>
      )}

      <div className="org-tabs" role="tablist" aria-label={t.eventLists}>
        {([
          ["upcoming", t.tabUpcoming],
          ["drafts", t.tabDrafts],
          ["closed", t.tabClosed],
        ] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} aria-controls="org-list" className="org-tab" onClick={() => setTab(id)}>
            {label} <span className="org-tab__count">{groups[id].length}</span>
          </button>
        ))}
      </div>

      <section id="org-list" role="tabpanel" aria-live="polite">
        {loadError && (
          <div className="org-empty">
            <p>{t.loadError}</p>
            <button type="button" className="org-btn org-btn--secondary" onClick={refresh}><Icon name="refresh" /> {t.tryAgain}</button>
          </div>
        )}
        {!loadError && events === null && <p className="org-empty">{t.loading}</p>}
        {!loadError && events !== null && list.length === 0 && (
          <div className="org-empty">
            <p>{tab === "upcoming" ? t.emptyUpcoming : tab === "drafts" ? t.emptyDrafts : t.emptyClosed}</p>
            {tab !== "closed" && <Link href="/organizer/events/new" className="org-btn org-btn--secondary"><Icon name="plus" /> {t.addAnEvent}</Link>}
          </div>
        )}
        <ul className="org-list">
          {list.map((e) => {
            const p = dateParts(e.startsAt, t.locale);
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
                  {USE_API && organizations.length > 1 && <p className="org-meta">{e.organization.name}</p>}
                  {e.speaker && <p className="org-meta"><Icon name="user" size={16} /> {e.speaker}</p>}
                  <p className="org-meta"><Icon name="pin" size={16} /> {e.venue.name}</p>
                  <div className="org-card__status"><StatusBadge event={e} /></div>
                </div>
                <div className="org-card__actions">
                  {e.status === "draft" && (
                    <button type="button" className="org-btn org-btn--primary" disabled={busy} onClick={() => act(e, "publish")}>
                      <Icon name="send" /> {busy ? t.publishing : t.publish}
                    </button>
                  )}
                  {listed && e.status !== "confirmed" && (
                    <button type="button" className="org-btn org-btn--primary" disabled={busy} onClick={() => act(e, "confirm")}>
                      <Icon name="check" /> {busy ? t.confirming : t.confirmEvent}
                    </button>
                  )}
                  {listed && e.status === "confirmed" && (
                    <button type="button" className="org-btn org-btn--secondary" disabled={busy} onClick={() => act(e, "confirm")}>
                      <Icon name="refresh" /> {busy ? t.confirming : t.confirmStillOn}
                    </button>
                  )}
                  {(e.status === "draft" || listed) && (
                    <Link href={`/organizer/events/${e.id}/edit`} className="org-btn org-btn--secondary"><Icon name="edit" /> {t.edit}</Link>
                  )}
                  {listed && (
                    <button type="button" className="org-btn org-btn--danger-ghost" disabled={busy} onClick={() => setCancelTarget(e)}>
                      <Icon name="x" /> {t.cancelEvent}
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
            <h2 id="cancel-title">{t.cancelTitle(cancelTarget.title)}</h2>
            <p>{t.cancelBody1}<strong>{t.cancelBodyStrong}</strong>{t.cancelBody2}</p>
            <div className="org-dialog__actions">
              <button type="button" className="org-btn org-btn--secondary" onClick={() => setCancelTarget(null)} autoFocus>{t.keepEvent}</button>
              <button type="button" className="org-btn org-btn--danger" disabled={busyId === cancelTarget.id} onClick={() => act(cancelTarget, "cancel")}>
                {busyId === cancelTarget.id ? t.cancelling : t.yesCancel}
              </button>
            </div>
          </>
        )}
      </dialog>

      <div className="org-toast-region" aria-live="polite" role="status">
        {toast && (
          <div className={`org-toast org-toast--${toast.kind}`}>
            <Icon name={toast.kind === "ok" ? "checkCircle" : "alert"} />
            <span>{toast.text(t)}</span>
            <button type="button" className="org-icon-btn" aria-label={t.dismiss} onClick={() => setToast(null)}><Icon name="x" size={18} /></button>
          </div>
        )}
      </div>
    </>
  );
}
