"use client";

import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import type { Organization } from "../../lib/contracts";
import { listOrganizerOrganizations, USE_API } from "../../lib/organizer/store";
import { getBrowserSupabase } from "../../lib/supabase/browser";
import { useLang } from "./i18n";

const OrganizationContext = createContext<Organization[]>([]);
export const useOrganizerOrganizations = () => useContext(OrganizationContext);

export default function OrganizerGate({ children }: { children: ReactNode }) {
  const { t } = useLang();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [configError, setConfigError] = useState(false);
  const [access, setAccess] = useState<{ userId: string; organizations: Organization[]; error: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState<"signin" | "signout" | null>(null);
  const userId = session?.user.id;

  useEffect(() => {
    if (!USE_API) return;
    try {
      const { data: { subscription } } = getBrowserSupabase().auth.onAuthStateChange(
        (_event, nextSession) => {
          setSession(nextSession);
          setAccess((previous) => previous?.userId === nextSession?.user.id ? previous : null);
        }
      );
      return () => subscription.unsubscribe();
    } catch {
      setConfigError(true);
    }
  }, []);

  useEffect(() => {
    if (!USE_API || !userId) return;
    let active = true;
    listOrganizerOrganizations().then(
      (organizations) => { if (active) setAccess({ userId, organizations, error: false }); },
      () => { if (active) setAccess({ userId, organizations: [], error: true }); }
    );
    return () => { active = false; };
  }, [userId, attempt]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setAuthError(null);
    try {
      const { error } = await getBrowserSupabase().auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      setPassword("");
    } catch {
      setAuthError("signin");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setAuthError(null);
    try {
      const { error } = await getBrowserSupabase().auth.signOut();
      if (error) throw error;
      setAccess(null);
    } catch {
      setAuthError("signout");
    } finally {
      setBusy(false);
    }
  }

  if (!USE_API) return children;
  if (configError) return <p className="org-banner org-banner--error" role="alert">{t.authConfig}</p>;
  if (session === undefined) return <p className="org-empty" role="status">{t.authLoading}</p>;
  if (!session) {
    return (
      <section className="org-auth-card">
        <h1>{t.authTitle}</h1>
        <p className="org-lead">{t.authHelp}</p>
        <form onSubmit={signIn} aria-busy={busy}>
          <div className="org-field">
            <label htmlFor="org-auth-email">{t.authEmail}</label>
            <input id="org-auth-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="org-field">
            <label htmlFor="org-auth-password">{t.authPassword}</label>
            <input id="org-auth-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {authError === "signin" && <p className="org-banner org-banner--error" role="alert">{t.authError}</p>}
          <button className="org-btn org-btn--primary org-btn--block" disabled={busy} type="submit">{busy ? t.authSigningIn : t.authSignIn}</button>
        </form>
      </section>
    );
  }

  const current = access?.userId === userId ? access : null;
  const signOutButton = <button type="button" onClick={signOut} disabled={busy} className="org-btn org-btn--secondary">{t.authSignOut}</button>;
  if (!current) return <p className="org-empty" role="status">{t.authLoading}</p>;

  if (current.error || current.organizations.length === 0) {
    return (
      <section className="org-auth-card">
        <h1>{t.organizer}</h1>
        <p role="alert">{current.error ? t.authAccessError : t.authNoMembership}</p>
        {authError === "signout" && <p role="alert">{t.authSignOutError}</p>}
        {current.error && <button className="org-btn org-btn--primary org-btn--block" onClick={() => { setAccess(null); setAttempt((n) => n + 1); }}>{t.tryAgain}</button>}
        {signOutButton}
      </section>
    );
  }

  return (
    <OrganizationContext.Provider value={current.organizations}>
      <div className="org-auth-bar">
        <span>{session.user.email ?? t.organizer}</span>
        {signOutButton}
      </div>
      {authError === "signout" && <p className="org-banner org-banner--warn" role="alert">{t.authSignOutError}</p>}
      {children}
    </OrganizationContext.Provider>
  );
}
