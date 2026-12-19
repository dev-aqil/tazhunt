"use client";

/**
 * Attendance streak + sponsored meal coupons (issue #11, stretch).
 * DEMO ONLY: progress and coupons live in this browser. Attendance uses an explicit
 * demo check-in (saving an event is NOT attendance). No real sponsors or transactions.
 */
import { useEffect, useState } from "react";
import "./rewards.css";

const KEY = "tazhunt.rewards.demo.v1";
const GOAL = 10;
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

interface Coupon { id: string; title: string; icon: string; code: string; used: boolean; sponsor: string }
interface State { attended: number; streakWeeks: number; week: boolean[]; coupons: Coupon[] }

const seed = (): State => ({
  attended: 8,
  streakWeeks: 3,
  week: [true, true, true, true, true, true, false],
  coupons: [
    { id: "c1", title: "RM10 meal voucher", icon: "🍛", code: "TAZ-MEAL-4821", used: false, sponsor: "Anonymous community donor" },
    { id: "c2", title: "15% café discount", icon: "☕", code: "TAZ-CAFE-1937", used: false, sponsor: "Local café partner (example)" },
  ],
});

/** Monday-first weekday index for today in Malaysia time. */
function todayIndex() {
  const d = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kuala_Lumpur", weekday: "short" }).format(new Date());
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(d);
}

export default function ProfileRewards({ onFindNearby }: { onFindNearby: () => void }) {
  const [s, setS] = useState<State | null>(null);
  const [open, setOpen] = useState<Coupon | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      setS(raw ? (JSON.parse(raw) as State) : seed());
    } catch {
      setS(seed());
    }
  }, []);

  const save = (next: State) => {
    setS(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };

  if (!s) return null;

  const progress = s.attended % GOAL;
  const remaining = GOAL - progress;

  function checkIn() {
    if (!s) return;
    const week = [...s.week];
    const i = todayIndex();
    if (i >= 0) week[i] = true;
    const attended = s.attended + 1;
    const coupons = [...s.coupons];
    if (attended % GOAL === 0) {
      coupons.unshift({ id: `c${Date.now()}`, title: "Sponsored nasi lemak meal", icon: "🍛", code: `TAZ-NL-${Math.floor(1000 + Math.random() * 9000)}`, used: false, sponsor: "Anonymous community donor" });
      setMsg("Alhamdulillah! You unlocked a sponsored meal coupon.");
    } else {
      setMsg(`Attendance recorded on this device. ${GOAL - (attended % GOAL)} more to unlock a meal.`);
    }
    save({ ...s, attended, week, coupons });
  }

  function markUsed(c: Coupon) {
    if (!s) return;
    save({ ...s, coupons: s.coupons.map((x) => (x.id === c.id ? { ...x, used: true } : x)) });
    setOpen({ ...c, used: true });
  }

  return (
    <section className="rw" aria-labelledby="rw-title">
      <div className="rw-attend">
        <h2 id="rw-title">Your attendance</h2>
        <div className="rw-stats">
          <div className="rw-stat rw-stat--main">
            <span className="rw-stat__icon" aria-hidden="true">📅</span>
            <span><strong>{s.attended}</strong><small>Events attended</small></span>
          </div>
          <div className="rw-stat">
            <span className="rw-stat__icon" aria-hidden="true">🔥</span>
            <span><strong>{s.streakWeeks}-week</strong><small>streak</small></span>
          </div>
        </div>
        <ol className="rw-week" aria-label="This week">
          {DAYS.map((d, i) => (
            <li key={d}>
              <span>{d}</span>
              <span className={`rw-dot${s.week[i] ? " is-on" : ""}`} aria-label={s.week[i] ? `${d}: attended` : `${d}: not yet`}>{s.week[i] ? "✓" : ""}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="rw-card">
        <div className="rw-goal">
          <div className="rw-goal__img" aria-hidden="true">🍛</div>
          <div className="rw-goal__body">
            <h3>Sponsored meal coupon</h3>
            <p className="rw-goal__count">{progress} / {GOAL} events</p>
            <div className="rw-bar" role="progressbar" aria-valuemin={0} aria-valuemax={GOAL} aria-valuenow={progress} aria-label="Progress to next meal coupon">
              {Array.from({ length: GOAL }, (_, i) => <span key={i} className={i < progress ? "is-on" : ""} />)}
            </div>
            <p className="rw-unlock">🎁 {remaining} more event{remaining > 1 ? "s" : ""} to unlock</p>
            <p className="rw-sponsor">Community funding through infaq/sedekah</p>
          </div>
        </div>
        <button type="button" className="student-button" onClick={onFindNearby}>Find nearby events</button>
        <button type="button" className="student-button secondary" onClick={checkIn}>Check in at today&apos;s event</button>
        {msg && <p className="rw-msg" role="status">{msg}</p>}
      </div>

      <h2 className="rw-h">My coupons</h2>
      {s.coupons.length === 0 && <p className="student-muted">No coupons yet.</p>}
      {s.coupons.map((c) => (
        <div key={c.id} className="rw-coupon">
          <div className="rw-coupon__img" aria-hidden="true">{c.icon}</div>
          <div className="rw-coupon__body">
            <h3>{c.title}</h3>
            <span className={`rw-state${c.used ? " is-used" : ""}`}>{c.used ? "Used" : "✓ Ready to use"}</span>
          </div>
          <button type="button" className="rw-view" onClick={() => setOpen(c)}>View coupon</button>
        </div>
      ))}

      <p className="rw-disclaimer">Attendance and coupons are stored on this device. Coupon redemption is currently unavailable.</p>

      {open && (
        <div className="rw-modal" role="dialog" aria-modal="true" aria-labelledby="rw-modal-title" onClick={() => setOpen(null)}>
          <div className="rw-modal__box" onClick={(e) => e.stopPropagation()}>
            <div className="rw-modal__icon" aria-hidden="true">{open.icon}</div>
            <h3 id="rw-modal-title">{open.title}</h3>
            <p className="student-muted">Your coupon code</p>
            <p className={`rw-code${open.used ? " is-used" : ""}`}>{open.code}</p>
            <p className="rw-sponsor">Funding category: {open.sponsor.replace(/\s*\(example\)/gi, "")}</p>
            {open.used ? (
              <p className="rw-state is-used">Already used</p>
            ) : (
              <button type="button" className="student-button" onClick={() => markUsed(open)}>Mark as used</button>
            )}
            <button type="button" className="student-button secondary" onClick={() => setOpen(null)} autoFocus>Close</button>
          </div>
        </div>
      )}
    </section>
  );
}
