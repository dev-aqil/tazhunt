"use client";

import Link from "next/link";
import { LangSwitch, TextSizeSwitch, ThemeSwitch, useLang } from "./i18n";
import { Logo } from "./ui";

export default function Header() {
  const { t } = useLang();
  return (
    <header className="org-header">
      <div className="org-wrap org-header__inner">
        <Link href="/organizer" className="org-brand" aria-label="TazHunt">
          <Logo />
          <span>TazHunt</span>
          <span className="org-brand__tag">{t.organizer}</span>
        </Link>
        <div className="org-header__right">
          <TextSizeSwitch />
          <ThemeSwitch />
          <LangSwitch />
          <Link href="/" className="org-nav__link">{t.studentView}</Link>
        </div>
      </div>
    </header>
  );
}
