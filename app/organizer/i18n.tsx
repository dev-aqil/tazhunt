"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "ms" | "en";

const en = {
  locale: "en-MY",
  organizer: "Organizer",
  studentView: "Student view",
  langLabel: "Language",
  textSize: "Text size",
  textNormal: "Normal text",
  textLarge: "Large text",
  textXL: "Extra large text",
  theme: "Appearance",
  lightMode: "Light mode",
  darkMode: "Dark mode",
  yourEvents: "Your events",
  statUpcoming: "Upcoming",
  statPending: "Need confirming",
  statDrafts: "Drafts",
  statCancelled: "Cancelled",
  needsAction: "Needs action",
  allConfirmed: "All confirmed",
  demoNote: "Demo data: these events are examples, saved in this browser only.",
  resetDemo: "Reset demo",
  demoReset: "Demo data reset.",
  mosqueDashboard: "Mosque dashboard",
  authTitle: "Organizer sign in",
  authHelp: "Use the account provided by your mosque or event organization.",
  authEmail: "Email",
  authPassword: "Password",
  authSignIn: "Sign in",
  authSigningIn: "Signing in...",
  authSignOut: "Sign out",
  authLoading: "Checking your organizer access...",
  authError: "Couldn't sign in. Check your email and password and try again.",
  authNoMembership: "This account is not assigned to an organizer. Ask your administrator to grant access.",
  authAccessError: "Couldn't check your organizer access. Try again.",
  authSignOutError: "Couldn't sign out. Try again.",
  authConfig: "Organizer access is unavailable. Ask the administrator to configure Supabase.",
  errUnauthorized: "Your session expired. Sign out and sign in again.",
  errForbidden: "Your account does not have permission to manage this event.",
  errConflict: "Someone updated this event. Refresh and try again.",
  errPublishRetry: "The draft was saved, but publishing could not be confirmed. Retry to finish the same event.",
  errImageDecode: "Couldn't read this image. Choose another file or enter the details manually.",
  errPosterCheck: "Poster safety check failed. Choose another image or enter details manually.",
  posterSafety: "Poster checked for payment QR codes and bank details. Verify the preview before publishing.",
  posterSummary: "AI-generated summary: verify it against the poster.",
  posterYear: "No year printed; the next upcoming date was suggested. Verify the year.",
  posterPrayer: (prayer: string, zone: string) => `Suggested time: ${prayer} + 30 minutes (JAKIM, ${zone}). Change it if needed.`,
  posterPrayerFailed: "Prayer time unavailable. Enter the start time manually.",
  posterDemo: "These are example poster suggestions. Check and replace them before publishing.",
  posterPreviewOnly: "Poster preview only. Event details will be saved; the new poster image is not uploaded yet.",
  verified: "Verified organizer",
  verificationPending: "Verification pending",
  addEvent: "Add event",
  needConfirm: (n: number) => `${n} event${n > 1 ? "s" : ""} need${n > 1 ? "" : "s"} confirming.`,
  needConfirmHint: "Confirm a day or a few hours before so students know it's still on.",
  tabUpcoming: "Upcoming",
  tabDrafts: "Drafts",
  tabClosed: "Past & cancelled",
  eventLists: "Event lists",
  loading: "Loading your events…",
  loadError: "Couldn't load your events. Check your connection and try again.",
  tryAgain: "Try again",
  emptyUpcoming: "No upcoming events yet.",
  emptyDrafts: "No drafts.",
  emptyClosed: "Nothing here yet.",
  addAnEvent: "Add an event",
  publish: "Publish",
  publishing: "Publishing…",
  confirmEvent: "Confirm event",
  confirming: "Confirming…",
  confirmStillOn: "Confirm it's still on",
  edit: "Edit",
  cancelEvent: "Cancel event",
  cancelTitle: (t: string) => `Cancel “${t}”?`,
  cancelBody1: "Students who saved it will see it as ",
  cancelBodyStrong: "Cancelled",
  cancelBody2: ". You can't undo this.",
  keepEvent: "Keep event",
  yesCancel: "Yes, cancel event",
  cancelling: "Cancelling…",
  dismiss: "Dismiss",
  toastPublished: (t: string) => `“${t}” is published. Students can now find it.`,
  toastConfirmed: (t: string) => `“${t}” is confirmed. Students will see it's still on.`,
  toastCancelled: (t: string) => `“${t}” is cancelled. Students will see it as cancelled.`,
  donePublished: "Event published. Students can now find it.",
  doneDraft: "Draft saved. Students can't see it until you publish.",
  doneUpdated: "Changes saved.",
  doneChanged: "Changes saved. Please confirm the event again so students know it's still on.",
  errNotFound: "This event no longer exists.",
  errInvalidState: "That action isn't allowed for this event's current status.",
  errGeneric: "Something went wrong. Please try again.",
  // Badges
  badgeDraft: "Draft: students can't see this yet",
  badgeWaiting: "Not confirmed yet",
  badgeChanged: "Details changed: please confirm again",
  badgeConfirmed: "Confirmed",
  badgeCancelled: "Cancelled",
  badgeCompleted: "Completed",
  today: "today",
  yesterday: "yesterday",
  // Form
  backToEvents: "Back to my events",
  createEvent: "Create event",
  editEvent: "Edit event",
  steps: "Steps",
  stepPoster: "Poster",
  stepCheck: "Check details",
  stepPublish: "Publish",
  posterQ: "Have a poster for this event?",
  posterLead: "Upload it and we'll try to fill in the details for you. You'll check everything before it goes live.",
  choosePoster: "Choose poster image",
  posterFormats: "JPG, PNG or WebP, up to 5 MB",
  noPoster: "No poster, I'll type the details",
  posterAlt: "Uploaded event poster",
  changePoster: "Change poster",
  addPoster: "Add poster",
  optionalShort: "Optional",
  readingPoster: "Reading your poster…",
  foundStrong: "We filled in what we could read.",
  foundBody: "Please check each field marked “From poster” and complete the rest.",
  hintDate: (x: string) => `Poster date: “${x}”`,
  hintTime: (x: string) => `Poster time: “${x}”`,
  hintVenue: (x: string) => `Poster venue: “${x}”. Pick the matching venue.`,
  aiUnavailable: "Auto-fill isn't available right now. Please type the details. Your poster is still attached.",
  significantWarn: "If you change the date, time or venue, you'll need to confirm the event again.",
  fromPoster: "From poster · please check",
  optional: "(optional)",
  title: "Title",
  speaker: "Speaker",
  date: "Date",
  starts: "Starts",
  ends: "Ends",
  venue: "Venue",
  topic: "Topic",
  notes: "Notes for students",
  phTitle: "e.g. Kuliah Maghrib",
  phSpeaker: "e.g. Ustaz Mirza bin Ahmad",
  chooseVenue: "Choose a venue…",
  phTopic: "e.g. Tafsir, Fiqh, Sirah",
  phNotes: "e.g. Open to all. Light refreshments after.",
  topicHelp: "Helps students search for it.",
  dateHelp: "Tap to pick from the calendar",
  errTitle: "Enter a title, for example “Kuliah Maghrib”.",
  errDate: "Choose the date.",
  errStart: "Choose the start time.",
  errEnd: "End time must be after the start time.",
  errVenue: "Choose where it takes place.",
  errImage: "Choose a JPG, PNG or WebP image up to 5 MB.",
  errVenues: "Couldn't load venues. Refresh the page to try again.",
  errSave: "Couldn't save. Check your connection and try again.",
  publishEvent: "Publish event",
  saveDraft: "Save draft",
  saving: "Saving…",
  savePublish: "Save & publish",
  saveChanges: "Save changes",
  publishHelp1: "Publishing makes it visible to students as ",
  publishHelp2: ". Confirm it closer to the day from your dashboard.",
  loadingEvent: "Loading event…",
  cantEdit: "This event is cancelled or finished and can't be edited.",
  backToDashboard: "Back to dashboard",
  errLoadEvent: "Couldn't load this event.",
};

export type Dict = typeof en;

const ms: Dict = {
  locale: "ms-MY",
  organizer: "Penganjur",
  studentView: "Paparan pelajar",
  langLabel: "Bahasa",
  textSize: "Saiz teks",
  textNormal: "Teks biasa",
  textLarge: "Teks besar",
  textXL: "Teks sangat besar",
  theme: "Paparan",
  lightMode: "Mod cerah",
  darkMode: "Mod gelap",
  yourEvents: "Acara anda",
  statUpcoming: "Akan datang",
  statPending: "Perlu disahkan",
  statDrafts: "Draf",
  statCancelled: "Dibatalkan",
  needsAction: "Perlu tindakan",
  allConfirmed: "Semua disahkan",
  demoNote: "Data demo: acara ini contoh sahaja, disimpan dalam pelayar ini sahaja.",
  resetDemo: "Set semula demo",
  demoReset: "Data demo telah ditetapkan semula.",
  mosqueDashboard: "Papan pemuka masjid",
  authTitle: "Log masuk penganjur",
  authHelp: "Gunakan akaun yang diberikan oleh masjid atau organisasi anda.",
  authEmail: "E-mel",
  authPassword: "Kata laluan",
  authSignIn: "Log masuk",
  authSigningIn: "Sedang log masuk...",
  authSignOut: "Log keluar",
  authLoading: "Menyemak akses penganjur...",
  authError: "Tidak dapat log masuk. Semak e-mel dan kata laluan, kemudian cuba lagi.",
  authNoMembership: "Akaun ini belum diberikan akses penganjur. Hubungi pentadbir anda.",
  authAccessError: "Tidak dapat menyemak akses penganjur. Sila cuba lagi.",
  authSignOutError: "Tidak dapat log keluar. Sila cuba lagi.",
  authConfig: "Akses penganjur tidak tersedia. Hubungi pentadbir untuk konfigurasi Supabase.",
  errUnauthorized: "Sesi anda tamat. Log keluar dan log masuk semula.",
  errForbidden: "Akaun anda tidak dibenarkan mengurus acara ini.",
  errConflict: "Acara ini telah dikemas kini. Muat semula dan cuba lagi.",
  errPublishRetry: "Draf telah disimpan, tetapi penerbitan belum disahkan. Cuba lagi untuk acara yang sama.",
  errImageDecode: "Gambar tidak dapat dibaca. Pilih fail lain atau taip butiran secara manual.",
  errPosterCheck: "Semakan keselamatan poster gagal. Pilih gambar lain atau taip butiran.",
  posterSafety: "Poster disemak untuk kod QR pembayaran dan butiran bank. Semak pratonton sebelum disiarkan.",
  posterSummary: "Ringkasan AI: semak dengan poster asal.",
  posterYear: "Tahun tidak dicetak; tarikh akan datang dicadangkan. Semak tahun.",
  posterPrayer: (prayer: string, zone: string) => `Cadangan masa: ${prayer} + 30 minit (JAKIM, ${zone}). Ubah jika perlu.`,
  posterPrayerFailed: "Waktu solat tidak tersedia. Masukkan masa secara manual.",
  posterDemo: "Ini ialah contoh cadangan poster. Semak dan ganti sebelum disiarkan.",
  posterPreviewOnly: "Pratonton poster sahaja. Butiran acara akan disimpan; gambar poster baharu belum dimuat naik.",
  verified: "Penganjur disahkan",
  verificationPending: "Pengesahan dalam proses",
  addEvent: "Tambah acara",
  needConfirm: (n: number) => `${n} acara perlu disahkan.`,
  needConfirmHint: "Sahkan sehari atau beberapa jam sebelum supaya pelajar tahu ia tetap diadakan.",
  tabUpcoming: "Akan datang",
  tabDrafts: "Draf",
  tabClosed: "Lepas & dibatalkan",
  eventLists: "Senarai acara",
  loading: "Memuatkan acara anda…",
  loadError: "Tidak dapat memuatkan acara anda. Semak sambungan dan cuba lagi.",
  tryAgain: "Cuba lagi",
  emptyUpcoming: "Belum ada acara akan datang.",
  emptyDrafts: "Tiada draf.",
  emptyClosed: "Belum ada apa-apa di sini.",
  addAnEvent: "Tambah acara",
  publish: "Terbitkan",
  publishing: "Menerbitkan…",
  confirmEvent: "Sahkan acara",
  confirming: "Mengesahkan…",
  confirmStillOn: "Sahkan masih diadakan",
  edit: "Ubah",
  cancelEvent: "Batalkan acara",
  cancelTitle: (t: string) => `Batalkan “${t}”?`,
  cancelBody1: "Pelajar yang menyimpannya akan melihatnya sebagai ",
  cancelBodyStrong: "Dibatalkan",
  cancelBody2: ". Tindakan ini tidak boleh dibuat asal.",
  keepEvent: "Kekalkan acara",
  yesCancel: "Ya, batalkan acara",
  cancelling: "Membatalkan…",
  dismiss: "Tutup",
  toastPublished: (t: string) => `“${t}” telah diterbitkan. Pelajar kini boleh menemuinya.`,
  toastConfirmed: (t: string) => `“${t}” telah disahkan. Pelajar akan tahu ia tetap diadakan.`,
  toastCancelled: (t: string) => `“${t}” telah dibatalkan. Pelajar akan melihatnya sebagai dibatalkan.`,
  donePublished: "Acara diterbitkan. Pelajar kini boleh menemuinya.",
  doneDraft: "Draf disimpan. Pelajar tidak dapat melihatnya sehingga anda menerbitkannya.",
  doneUpdated: "Perubahan disimpan.",
  doneChanged: "Perubahan disimpan. Sila sahkan acara sekali lagi supaya pelajar tahu ia tetap diadakan.",
  errNotFound: "Acara ini sudah tiada.",
  errInvalidState: "Tindakan ini tidak dibenarkan untuk status acara sekarang.",
  errGeneric: "Sesuatu tidak kena. Sila cuba lagi.",
  badgeDraft: "Draf: pelajar belum boleh melihatnya",
  badgeWaiting: "Belum disahkan",
  badgeChanged: "Butiran berubah: sila sahkan semula",
  badgeConfirmed: "Disahkan",
  badgeCancelled: "Dibatalkan",
  badgeCompleted: "Selesai",
  today: "hari ini",
  yesterday: "semalam",
  backToEvents: "Kembali ke acara saya",
  createEvent: "Cipta acara",
  editEvent: "Ubah acara",
  steps: "Langkah",
  stepPoster: "Poster",
  stepCheck: "Semak butiran",
  stepPublish: "Terbitkan",
  posterQ: "Ada poster untuk acara ini?",
  posterLead: "Muat naik poster dan kami akan cuba isikan butiran untuk anda. Anda akan menyemak semuanya sebelum ia disiarkan.",
  choosePoster: "Pilih gambar poster",
  posterFormats: "JPG, PNG atau WebP, sehingga 5 MB",
  noPoster: "Tiada poster, saya akan taip butiran",
  posterAlt: "Poster acara yang dimuat naik",
  changePoster: "Tukar poster",
  addPoster: "Tambah poster",
  optionalShort: "Pilihan",
  readingPoster: "Membaca poster anda…",
  foundStrong: "Kami telah isikan apa yang dapat dibaca.",
  foundBody: "Sila semak setiap ruangan bertanda “Daripada poster” dan lengkapkan yang lain.",
  hintDate: (x: string) => `Tarikh pada poster: “${x}”`,
  hintTime: (x: string) => `Masa pada poster: “${x}”`,
  hintVenue: (x: string) => `Tempat pada poster: “${x}”. Pilih tempat yang sepadan.`,
  aiUnavailable: "Isian automatik tidak tersedia sekarang. Sila taip butiran. Poster anda masih dilampirkan.",
  significantWarn: "Jika anda menukar tarikh, masa atau tempat, anda perlu mengesahkan acara sekali lagi.",
  fromPoster: "Daripada poster · sila semak",
  optional: "(pilihan)",
  title: "Tajuk",
  speaker: "Penceramah",
  date: "Tarikh",
  starts: "Mula",
  ends: "Tamat",
  venue: "Tempat",
  topic: "Topik",
  notes: "Nota untuk pelajar",
  phTitle: "cth. Kuliah Maghrib",
  phSpeaker: "cth. Ustaz Mirza bin Ahmad",
  chooseVenue: "Pilih tempat…",
  phTopic: "cth. Tafsir, Fiqh, Sirah",
  phNotes: "cth. Terbuka kepada semua. Jamuan ringan selepas majlis.",
  topicHelp: "Membantu pelajar mencarinya.",
  dateHelp: "Tekan untuk pilih dari kalendar",
  errTitle: "Masukkan tajuk, contohnya “Kuliah Maghrib”.",
  errDate: "Pilih tarikh.",
  errStart: "Pilih masa mula.",
  errEnd: "Masa tamat mesti selepas masa mula.",
  errVenue: "Pilih tempat acara.",
  errImage: "Pilih gambar JPG, PNG atau WebP sehingga 5 MB.",
  errVenues: "Tidak dapat memuatkan senarai tempat. Muat semula halaman untuk cuba lagi.",
  errSave: "Tidak dapat menyimpan. Semak sambungan dan cuba lagi.",
  publishEvent: "Terbitkan acara",
  saveDraft: "Simpan draf",
  saving: "Menyimpan…",
  savePublish: "Simpan & terbitkan",
  saveChanges: "Simpan perubahan",
  publishHelp1: "Selepas diterbitkan, pelajar akan melihatnya sebagai ",
  publishHelp2: ". Sahkan acara dari papan pemuka apabila hampir tiba harinya.",
  loadingEvent: "Memuatkan acara…",
  cantEdit: "Acara ini telah dibatalkan atau selesai dan tidak boleh diubah.",
  backToDashboard: "Kembali ke papan pemuka",
  errLoadEvent: "Tidak dapat memuatkan acara ini.",
};

const dicts: Record<Lang, Dict> = { en, ms };
const KEY = "tazhunt.lang";
const SCALE_KEY = "tazhunt.textScale";
const THEME_KEY = "tazhunt.theme";
export type Theme = "light" | "dark";
export const SCALES = [1, 1.15, 1.3] as const;
export type Scale = (typeof SCALES)[number];

const Ctx = createContext<{ lang: Lang; t: Dict; setLang: (l: Lang) => void; scale: Scale; setScale: (s: Scale) => void; theme: Theme; setTheme: (t: Theme) => void }>({
  lang: "en",
  t: en,
  setLang: () => {},
  scale: 1,
  setScale: () => {},
  theme: "light",
  setTheme: () => {},
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [scale, setScaleState] = useState<Scale>(1);
  const [theme, setThemeState] = useState<Theme>("light");

  useEffect(() => {
    const saved = window.localStorage.getItem(KEY);
    if (saved === "ms" || saved === "en") setLangState(saved);
    else if (navigator.language?.toLowerCase().startsWith("ms")) setLangState("ms");
    const s = Number(window.localStorage.getItem(SCALE_KEY));
    if ((SCALES as readonly number[]).includes(s)) setScaleState(s as Scale);
    const th = window.localStorage.getItem(THEME_KEY);
    if (th === "light" || th === "dark") setThemeState(th);
    else if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) setThemeState("dark");
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (l: Lang) => {
    setLangState(l);
    window.localStorage.setItem(KEY, l);
  };
  const setScale = (s: Scale) => {
    setScaleState(s);
    window.localStorage.setItem(SCALE_KEY, String(s));
  };
  const setTheme = (th: Theme) => {
    setThemeState(th);
    window.localStorage.setItem(THEME_KEY, th);
  };

  return (
    <Ctx.Provider value={{ lang, t: dicts[lang], setLang, scale, setScale, theme, setTheme }}>
      <div className="org" data-theme={theme} style={{ "--org-scale": scale } as React.CSSProperties}>{children}</div>
    </Ctx.Provider>
  );
}

export const useLang = () => useContext(Ctx);

/** Translate a StoreError code into the current language. */
export function errorText(t: Dict, code: string | undefined) {
  if (code === "UNAUTHORIZED") return t.errUnauthorized;
  if (code === "FORBIDDEN") return t.errForbidden;
  if (code === "EVENT_CONFLICT") return t.errConflict;
  if (code === "not_found" || code === "NOT_FOUND") return t.errNotFound;
  if (code === "invalid_state" || code === "INVALID_STATUS_TRANSITION") return t.errInvalidState;
  return t.errGeneric;
}

export function TextSizeSwitch() {
  const { t, scale, setScale } = useLang();
  const labels = [t.textNormal, t.textLarge, t.textXL];
  return (
    <div className="org-size" role="group" aria-label={t.textSize}>
      <span className="org-size__label" aria-hidden="true">{t.textSize}</span>
      {SCALES.map((s, i) => (
        <button key={s} type="button" aria-pressed={scale === s} aria-label={labels[i]} title={labels[i]} onClick={() => setScale(s)} style={{ fontSize: 15 + i * 4 }}>
          A
        </button>
      ))}
    </div>
  );
}

export function ThemeSwitch() {
  const { t, theme, setTheme } = useLang();
  return (
    <div className="org-lang org-theme" role="group" aria-label={t.theme}>
      <button type="button" aria-pressed={theme === "light"} aria-label={t.lightMode} title={t.lightMode} onClick={() => setTheme("light")}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
      </button>
      <button type="button" aria-pressed={theme === "dark"} aria-label={t.darkMode} title={t.darkMode} onClick={() => setTheme("dark")}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>
      </button>
    </div>
  );
}

export function LangSwitch() {
  const { lang, t, setLang } = useLang();
  return (
    <div className="org-lang" role="group" aria-label={t.langLabel}>
      <button type="button" aria-pressed={lang === "ms"} aria-label="Bahasa Melayu" onClick={() => setLang("ms")}>BM</button>
      <button type="button" aria-pressed={lang === "en"} aria-label="English" onClick={() => setLang("en")}>EN</button>
    </div>
  );
}
