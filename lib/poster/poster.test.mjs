import assert from "node:assert/strict";
import { test } from "node:test";
import { mapQueries, matchVenue, splitLocation, toMapPlaces } from "./venue.ts";
import { findQrPatterns } from "./qr-pattern.ts";
import { accountLikeNumbers, findBankDetails } from "./bank-details.ts";
import { formFromSuggestion, toEventInput, validatePosterForm } from "./form.ts";
import { detectPosterType, MAX_POSTER_BYTES, posterFileError } from "./image.ts";
import { formatTime, parseJakimPrayerTime, prayerFromTimeText, prayerFromTitle, startTimeAfterPrayer } from "./prayer.ts";
import { resolvePrintedDate, toPosterSuggestion } from "./suggestion.ts";

const venue = (id, name) => ({ id, name, address: "", latitude: 0, longitude: 0, photoUrl: null });
const now = new Date("2026-12-19T04:00:00Z");
const validForm = { title: " Kuliah ", speaker: "", date: "2026-12-19", time: "19:30", venue: "Masjid A", description: "" };

test("detects image types from bytes and rejects other files", () => {
  assert.equal(detectPosterType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  assert.equal(detectPosterType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "image/png");
  assert.equal(detectPosterType(new TextEncoder().encode("RIFF0000WEBPVP8 ")), "image/webp");
  assert.equal(detectPosterType(new TextEncoder().encode("RIFF0000WAVEfmt ")), null);
  assert.equal(detectPosterType(new TextEncoder().encode("<svg></svg>")), null);
  assert.equal(detectPosterType(new Uint8Array()), null);
});

test("checks file type and size, allowing exactly the limit", () => {
  assert.equal(posterFileError({ type: "image/png", size: MAX_POSTER_BYTES }), null);
  assert.match(posterFileError({ type: "image/png", size: MAX_POSTER_BYTES + 1 }), /5 MB/);
  assert.match(posterFileError({ type: "application/pdf", size: 10 }), /JPG/);
  assert.match(posterFileError({ type: "image/png", size: 0 }), /empty/);
});

test("turns missing or impossible AI values into null instead of guessing", () => {
  const empty = { title: null, speaker: null, date: null, time: null, venueName: null, description: null };
  for (const raw of [null, "text", [], { title: "  ", date: "2027-02-30", time: "25:00" }, { date: "22 Januari", time: "Selepas Maghrib" }]) {
    assert.deepEqual(toPosterSuggestion(raw), empty);
  }
  assert.equal(toPosterSuggestion({ date: "2028-02-29" }).date, "2028-02-29");
});

const savedVenues = [
  { ...venue("shas", "[DEMO] Masjid Sultan Haji Ahmad Shah (SHAS)"), address: "Jalan Gombak, 53100 Kuala Lumpur" },
  { ...venue("hidayah", "[DEMO] Surau Al-Hidayah Taman Melati"), address: "Jalan Taman Melati 1, 53100 Kuala Lumpur" },
  { ...venue("muttaqin", "[DEMO] Masjid Al-Muttaqin Wangsa Melawati"), address: "Jalan Wangsa Melawati 1, 53300 Kuala Lumpur" },
  { ...venue("dewan", "[DEMO] Dewan Kuliah Utama (Campus Hall)"), address: "Kampus Gombak, 53100 Kuala Lumpur" },
  { ...venue("salam", "Masjid As-Salam"), address: "Jalan USJ 4, 47600 Subang Jaya, Selangor" },
];
const match = (venueName, venueAddress = null) => matchVenue({ venueName, venueAddress }, savedVenues);

test("matches a venue written differently on the poster", () => {
  for (const [name, address, id] of [
    ["MASJID SULTAN HAJI AHMAD SHAH", null, "shas"], ["Masjid SHAS", "UIAM Gombak", "shas"], ["Masjid Sultan Ahmad Shah", "Gombak", "shas"],
    ["Surau Al Hidayah", "Dewan Solat Utama, Taman Melati, KL", "hidayah"], ["Msjd Al-Muttaqin", "53300 Kuala Lumpur", "muttaqin"],
    ["Masjid Assalam", "Subang Jaya", "salam"], ["Dewan Solat, Masjid As-Salam", null, "salam"], ["Dewan Kuliah Utama", "Gombak", "dewan"],
  ]) assert.equal(match(name, address)?.id, id, `${name}, ${address}`);
});

test("does not pick a venue of another type, place or name", () => {
  assert.equal(match("Masjid As-Salam", "Johor Bahru"), null);
  assert.equal(match("Masjid As-Salam", "Ampang, Selangor"), null);
  for (const [name, address] of [["Surau As-Salam", "Subang Jaya"], ["Dewan Sultan", null], ["Masjid Negara", "Kuala Lumpur"], ["Masjid", null], ["Kampus Gombak", null], [null, null], [null, "Kuala Lumpur"]]) {
    assert.equal(match(name, address), null, `${name}, ${address}`);
  }
});

test("leaves the venue blank when two saved venues fit", () => {
  const twins = [venue("a", "Masjid An-Nur"), venue("b", "Masjid An-Nur")];
  assert.equal(matchVenue({ venueName: "Masjid An-Nur", venueAddress: null }, twins), null);
});

test("leaves unclear fields blank in the form", () => {
  const form = formFromSuggestion(toPosterSuggestion({ title: "Tazkirah", venueName: "Unknown" }), "Unknown");
  assert.deepEqual(form, { title: "Tazkirah", speaker: "", date: "", time: "", venue: "Unknown", description: "" });
});

test("requires title, date, time and venue, but not speaker", () => {
  const errors = validatePosterForm({ title: " ", speaker: "", date: "", time: "", venue: " ", description: "" }, now);
  assert.deepEqual(Object.keys(errors).sort(), ["date", "time", "title", "venue"]);
  assert.deepEqual(validatePosterForm(validForm, now), {});
});

test("compares past times in Malaysia time", () => {
  assert.match(validatePosterForm({ ...validForm, time: "11:59" }, now).date, /passed/);
  assert.deepEqual(validatePosterForm({ ...validForm, time: "12:01" }, now), {});
});

test("builds the shared event input with a Malaysia timestamp", () => {
  assert.deepEqual(toEventInput(validForm), {
    title: "Kuliah", speaker: null, topic: null, description: null,
    startsAt: "2026-12-19T19:30:00+08:00", endsAt: null, posterUrl: null,
  });
});

test("recognises after any of the five prayers, in Malay and English", () => {
  const cases = {
    "Selepas Maghrib": "maghrib", "LEPAS SOLAT ISYAK": "isha", "Ba\u2019da Asar": "asr", "after Zohor prayer": "dhuhr",
    "Jumaat, selepas  solat Subuh": "fajr", "After Isha": "isha", "Selepas Maghrib hingga Isyak": "maghrib",
  };
  for (const [text, prayer] of Object.entries(cases)) assert.equal(prayerFromTimeText(text), prayer, text);
});

test("does not apply the prayer rule when the poster does not say after a prayer", () => {
  for (const text of ["Kuliah Maghrib", "Sebelum Maghrib", "Maghrib - Isyak", "15 minit selepas Maghrib", "Selepas solat Jumaat", "8:30 malam", "", null]) {
    assert.equal(prayerFromTimeText(text), null, String(text));
  }
});

test("adds 30 minutes, including over the hour, but not past midnight", () => {
  assert.equal(startTimeAfterPrayer("19:25"), "19:55");
  assert.equal(startTimeAfterPrayer("20:38"), "21:08");
  assert.equal(startTimeAfterPrayer("23:30"), null);
  assert.equal(formatTime("19:55"), "7:55 pm");
  assert.equal(formatTime("00:05"), "12:05 am");
});

test("reads a JAKIM day and rejects anything unexpected", () => {
  const day = { date: "19-Dis-2026", maghrib: "19:10:00" };
  assert.equal(parseJakimPrayerTime({ prayerTime: [day] }, "2026-12-19", "maghrib"), "19:10");
  assert.equal(parseJakimPrayerTime({ prayerTime: [day] }, "2026-12-20", "maghrib"), null);
  assert.equal(parseJakimPrayerTime({ prayerTime: [day] }, "2026-11-19", "maghrib"), null);
  assert.equal(parseJakimPrayerTime({ prayerTime: [day] }, "2026-12-19", "isha"), null);
  assert.equal(parseJakimPrayerTime({ prayerTime: { data: ["No data available"] } }, "2026-12-19", "maghrib"), null);
  assert.equal(parseJakimPrayerTime(null, "2026-12-19", "maghrib"), null);
});

/** Lays out lines down the page, 20 tall with a 10 gap. */
const layout = (...texts) => texts.map((text, index) => ({ text, box: { x0: 0, y0: index * 30, x1: 400, y1: index * 30 + 20 } }));

test("recognises account numbers but not dates, times or short numbers", () => {
  assert.deepEqual(accountLikeNumbers("Maybank 5628 3451 2290"), ["562834512290"]);
  assert.deepEqual(accountLikeNumbers("No. Akaun: 1234-5678-9012-34"), ["12345678901234"]);
  assert.deepEqual(accountLikeNumbers("l234O67B90"), ["1234067890"]);
  for (const text of ["22/01/2027 19:30 - 21:30", "22.01.2027 8.30 malam", "22-01-2027", "8.00 - 10.00", "47500 Subang Jaya", "Surah 18: 1-10", "SOLO BISOL"]) {
    assert.deepEqual(accountLikeNumbers(text), [], text);
  }
});

test("hides an account number together with its bank name", () => {
  const lines = layout("Kuliah Maghrib", "22 Januari 2027", "Maybank", "Tabung Masjid", "5628 3451 2290", "Semua dijemput hadir");
  assert.deepEqual(findBankDetails(lines), [{ x0: 0, y0: 60, x1: 400, y1: 140 }]);
});

test("hides a long number without a bank name, and an account label with an unreadable number", () => {
  assert.equal(findBankDetails(layout("Infaq", "5628 3451 2290")).length, 1);
  assert.equal(findBankDetails(layout("No. Akaun: ###")).length, 1);
});

test("keeps event details and contact numbers visible", () => {
  const lines = layout("Kuliah Maghrib", "Dewan Bank Rakyat", "22 Januari 2027", "8.00 - 10.00 malam", "Ikuti akaun Instagram kami", "Hubungi 012-345 6789", "Pejabat 03-5555 1234");
  assert.deepEqual(findBankDetails(lines), []);
});

test("hides a phone number given for payment", () => {
  assert.equal(findBankDetails(layout("DuitNow: 012-345 6789")).length, 1);
  assert.equal(findBankDetails(layout("DuitNow", "+60 12-345 6789")).length, 1);
});

const TODAY = "2026-12-19";

test("uses the printed year and checks it against the printed weekday", () => {
  const printed = { dateText: "Jumaat, 22 Januari 2027", day: 22, month: 1, year: 2027 };
  assert.deepEqual(resolvePrintedDate(printed, TODAY), { date: "2027-01-22", isYearAssumed: false });
  assert.equal(resolvePrintedDate({ ...printed, dateText: "Sabtu, 22 Januari 2027" }, TODAY).date, null);
});

test("uses the next upcoming date when no year is printed, even if the AI supplies one", () => {
  assert.deepEqual(resolvePrintedDate({ dateText: "Sabtu, 16 Januari", day: 16, month: 1, year: null }, TODAY), { date: "2027-01-16", isYearAssumed: true });
  assert.deepEqual(resolvePrintedDate({ dateText: "16 Januari", day: 16, month: 1, year: 2024 }, TODAY), { date: "2027-01-16", isYearAssumed: true });
  assert.equal(resolvePrintedDate({ dateText: "19 Dis", day: 19, month: 12 }, TODAY).date, "2026-12-19");
  assert.equal(resolvePrintedDate({ dateText: "18 Dis", day: 18, month: 12 }, TODAY).date, "2027-12-18");
});

test("leaves an unreadable or impossible date blank", () => {
  for (const printed of [{}, { day: 1, month: 1 }, { dateText: "Setiap Jumaat", day: null, month: null }, { dateText: "31 Februari 2027", day: 31, month: 2, year: 2027 }]) {
    assert.deepEqual(resolvePrintedDate(printed, TODAY), { date: null, isYearAssumed: false });
  }
});

test("uses the prayer an event is named after, but not a talk about a prayer", () => {
  const cases = { "KULIAH MAGHRIB": "maghrib", "Kuliah Khas Subuh": "fajr", "Maghrib Talk": "maghrib", "Tazkirah Zohor": "dhuhr", "Kuliah Selepas Isyak": "isha" };
  for (const [title, prayer] of Object.entries(cases)) assert.equal(prayerFromTitle(title), prayer, title);
  for (const title of ["Keajaiban Solat Subuh", "Kuliah Perdana", "Ceramah Solat Subuh Berjemaah", "", null]) assert.equal(prayerFromTitle(title), null, String(title));
});

test("reads typed locations and simplifies the second map search", () => {
  assert.deepEqual(splitLocation(" Surau A , Seksyen 20,, Shah Alam"), { venueName: "Surau A", venueAddress: "Seksyen 20, Shah Alam" });
  assert.deepEqual(splitLocation(""), { venueName: null, venueAddress: null });
  assert.deepEqual(mapQueries("Surau A, Aras 2, Shah Alam"), ["Surau A, Aras 2, Shah Alam", "Surau A, Shah Alam"]);
  assert.deepEqual(mapQueries("Surau A, Shah Alam"), ["Surau A, Shah Alam"]);
});

test("keeps only complete map places", () => {
  const good = { display_name: "Surau A, Jalan 1, Shah Alam, Malaysia", lat: "3.05", lon: "101.54" };
  assert.deepEqual(toMapPlaces([good, { display_name: "B", lat: "x", lon: "1" }, { lat: "1", lon: "1" }, null]), [{ name: "Surau A", address: "Jalan 1, Shah Alam", latitude: 3.05, longitude: 101.54 }]);
  assert.throws(() => toMapPlaces({ error: "blocked" }));
});

/** Draws a 29-dot QR-like code: three corner marks and random dots, 8 pixels a dot. */
function drawCode(height) {
  const size = 400;
  const gray = new Uint8ClampedArray(size * height).fill(255);
  const isMark = (x, y) => [[0, 0], [22, 0], [0, 22]].some(([left, top]) => {
    const ring = Math.max(Math.abs(x - left - 3), Math.abs(y - top - 3));
    return ring === 3 || ring <= 1;
  });
  const isNearMark = (x, y) => (x < 8 && y < 8) || (x > 20 && y < 8) || (x < 8 && y > 20);
  let seed = 7;
  for (let row = 0; row < 29; row++) for (let column = 0; column < 29; column++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    if (!(isNearMark(column, row) ? isMark(column, row) : seed > 1073741824)) continue;
    for (let y = 80 + row * 8; y < Math.min(height, 88 + row * 8); y++) gray.fill(0, y * size + 80 + column * 8, y * size + 88 + column * 8);
  }
  return [gray, size, height];
}

test("finds a QR pattern even when it is cut off, and nothing on a plain poster", () => {
  for (const height of [400, 220]) {
    const [box] = findQrPatterns(...drawCode(height));
    assert.ok(box && box.x0 <= 90 && box.y0 <= 90 && box.x1 >= 300 && box.y1 >= Math.min(height, 300), JSON.stringify(box));
  }
  assert.deepEqual(findQrPatterns(new Uint8ClampedArray(160000).fill(255), 400, 400), []);
});
