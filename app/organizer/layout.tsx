import type { Metadata } from "next";
import Header from "./Header";
import { LangProvider } from "./i18n";
import "./organizer.css";

export const metadata: Metadata = {
  title: "TazHunt for Organizers",
  description: "Publish, confirm and manage tazkirah for your mosque.",
};

export default function OrganizerLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <LangProvider>
      <div className="org">
        <Header />
        <main className="org-wrap org-main">{children}</main>
      </div>
    </LangProvider>
  );
}
