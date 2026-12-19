"use client";

import type { ReactNode } from "react";
import type { TazkirahEvent } from "../../lib/contracts";
import { useLang, type Dict } from "./i18n";

const TZ = "Asia/Kuala_Lumpur";

// ---------- Icons (inline, no dependency) ----------

const paths: Record<string, ReactNode> = {
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
  pin: <><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  checkCircle: <><circle cx="12" cy="12" r="9" /><path d="M8 12.5l3 3 5-6" /></>,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16v4z" /><path d="M14 6l4 4" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  upload: <><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></>,
  back: <path d="M15 5l-7 7 7 7" />,
  send: <><path d="M21 3L10 14" /><path d="M21 3l-7 18-4-7-7-4 18-7z" /></>,
  save: <><path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M7 3v5h8V3M7 21v-7h10v7" /></>,
  shield: <><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6l8-3z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>,
  alert: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 16.5v.5" /></>,
  refresh: <><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></>,
  scan: <><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" /><path d="M8 12h8" /></>,
};

export function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {paths[name]}
    </svg>
  );
}

export function Logo() {
  return (
    <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 3a10 10 0 0 0-10 10c0 7 10 15 10 15s10-8 10-15A10 10 0 0 0 20 3z" fill="var(--org-logo)" />
      <circle cx="20" cy="13" r="4" fill="var(--org-logo-dot)" />
      <path d="M4 26c6-2 11-1 16 3 5-4 10-5 16-3v8c-6-2-11-1-16 3-5-4-10-5-16-3z" fill="none" stroke="var(--org-logo)" strokeWidth="2.6" strokeLinejoin="round" />
    </svg>
  );
}

// ---------- Formatting (always Malaysia time) ----------

export function dateParts(iso: string, locale = "en-MY") {
  const d = new Date(iso);
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: TZ, ...o }).format(d);
  return { weekday: f({ weekday: "short" }), day: f({ day: "numeric" }), month: f({ month: "short" }), time: f({ hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase() };
}


/** Plain, absolute time for older users: "today, 10:15 am", "yesterday, 8:00 pm" or "Sat 19 Dec, 8:00 pm". */
export function whenLabel(iso: string, t: Dict) {
  const day = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
  const d = new Date(iso);
  const time = new Intl.DateTimeFormat(t.locale, { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).format(d).toLowerCase();
  if (day(d) === day(new Date())) return `${t.today}, ${time}`;
  if (day(d) === day(new Date(Date.now() - 86400000))) return `${t.yesterday}, ${time}`;
  const date = new Intl.DateTimeFormat(t.locale, { timeZone: TZ, weekday: "short", day: "numeric", month: "short" }).format(d);
  return `${date}, ${time}`;
}

/** "Saturday, 20 December 2026" from a YYYY-MM-DD input value (avoids dd/mm vs mm/dd confusion). */
export function longDate(ymd: string, locale = "en-MY") {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return "";
  return new Intl.DateTimeFormat(locale, { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${ymd}T12:00:00+08:00`));
}

/** Split an ISO timestamp into Malaysia-time date (YYYY-MM-DD) and time (HH:mm) for inputs. */
export function toInputs(iso: string | null) {
  if (!iso) return { date: "", time: "" };
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
  return { date, time };
}

// ---------- Status badge ----------

export function StatusBadge({ event }: { event: TazkirahEvent }) {
  const { t } = useLang();
  switch (event.status) {
    case "draft":
      return <span className="org-badge org-badge--draft"><Icon name="edit" size={18} /> {t.badgeDraft}</span>;
    case "published":
      return <span className="org-badge org-badge--waiting"><Icon name="clock" size={18} /> {t.badgeWaiting}</span>;
    case "changed":
      return <span className="org-badge org-badge--waiting"><Icon name="alert" size={18} /> {t.badgeChanged}</span>;
    case "confirmed":
      return (
        <span className="org-badge org-badge--ok">
          <Icon name="checkCircle" size={18} />
          <span>{t.badgeConfirmed}{event.lastConfirmedAt && <small> {whenLabel(event.lastConfirmedAt, t)}</small>}</span>
        </span>
      );
    case "cancelled":
      return <span className="org-badge org-badge--cancelled"><Icon name="x" size={18} /> {t.badgeCancelled}</span>;
    case "completed":
      return <span className="org-badge org-badge--draft">{t.badgeCompleted}</span>;
  }
}
