import type { Metadata } from "next";
import Header from "./Header";
import OrganizerGate from "./OrganizerGate";
import { LangProvider } from "./i18n";
import "./organizer.css";

export const metadata: Metadata = {
  title: "TazHunt for Organizers",
  description: "Publish, confirm and manage tazkirah for your mosque.",
};

export default function OrganizerLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <LangProvider>
      <Header />
      <main className="org-wrap org-main"><OrganizerGate>{children}</OrganizerGate></main>
    </LangProvider>
  );
}
