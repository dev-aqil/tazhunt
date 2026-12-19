import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "./ui";
import "./organizer.css";

export const metadata: Metadata = {
  title: "TazHunt for Organizers",
  description: "Publish, confirm and manage tazkirah for your mosque.",
};

export default function OrganizerLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="org">
      <header className="org-header">
        <div className="org-wrap org-header__inner">
          <Link href="/organizer" className="org-brand" aria-label="TazHunt organizer dashboard">
            <Logo />
            <span>TazHunt</span>
            <span className="org-brand__tag">Organizer</span>
          </Link>
          <nav className="org-nav" aria-label="Organizer">
            <Link href="/" className="org-nav__link">Student view</Link>
          </nav>
        </div>
      </header>
      <main className="org-wrap org-main">{children}</main>
    </div>
  );
}
