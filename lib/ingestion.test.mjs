import assert from "node:assert/strict";
import test from "node:test";
import {
  computeSourceHash,
  deduplicateCandidates,
  isAllowedFacebookUrl,
  matchKnownVenueId,
  matchesEventKeywords,
  normalizeToMalaysiaIso,
  parseTelegramChannelHtml,
  withRetry,
} from "./ingestion.mjs";

test("normalizeToMalaysiaIso converts UTC to +08:00 and rejects invalid dates", () => {
  assert.equal(normalizeToMalaysiaIso("2026-12-19T18:30:00Z"), "2026-12-20T02:30:00+08:00");
  assert.equal(normalizeToMalaysiaIso(null), null);
  assert.equal(normalizeToMalaysiaIso("not-a-date"), null);
});

test("matchKnownVenueId matches exact/unambiguous venues and ignores ambiguous ones", () => {
  const venues = [
    { id: "v1", name: "[DEMO] Masjid Sultan Haji Ahmad Shah (SHAS)" },
    { id: "v2", name: "[DEMO] Surau Al-Hidayah Taman Melati" },
  ];
  assert.equal(matchKnownVenueId("Masjid Sultan Haji Ahmad Shah (SHAS)", venues), "v1");
  assert.equal(matchKnownVenueId("Surau Al-Hidayah", venues), "v2");
  assert.equal(matchKnownVenueId("Unknown Hall", venues), null);
});

test("deduplicateCandidates prevents duplicates across repeated runs and forces draft status", () => {
  const item = {
    sourceType: "facebook_url_og",
    sourceId: null,
    sourceUrl: "https://web.facebook.com/example/posts/123",
    title: "Kuliah Maghrib",
    startsAt: null,
    venueName: "Masjid Test",
    status: "confirmed", // must be overridden to draft
  };
  const first = deduplicateCandidates([item, item]);
  assert.equal(first.unique.length, 1);
  assert.equal(first.deduplicated, 1);
  assert.equal(first.unique[0].status, "draft");

  const existing = new Set([first.unique[0].sourceHash]);
  const second = deduplicateCandidates([item], existing);
  assert.equal(second.unique.length, 0);
  assert.equal(second.deduplicated, 1);
});

test("computeSourceHash is deterministic for source identifiers", () => {
  const h1 = computeSourceHash({ sourceType: "facebook_page", sourceId: "event:42" });
  const h2 = computeSourceHash({ sourceType: "facebook_page", sourceId: "event:42" });
  const h3 = computeSourceHash({ sourceType: "facebook_page", sourceId: "event:43" });
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
});

test("isAllowedFacebookUrl accepts facebook hosts and rejects non-facebook URLs", () => {
  assert.equal(isAllowedFacebookUrl("https://web.facebook.com/story.php?story_fbid=1&id=2"), true);
  assert.equal(isAllowedFacebookUrl("https://www.facebook.com/events/123"), true);
  assert.equal(isAllowedFacebookUrl("https://fb.watch/abc/"), true);
  assert.equal(isAllowedFacebookUrl("https://example.com/facebook.com"), false);
  assert.equal(isAllowedFacebookUrl("file:///etc/passwd"), false);
});

test("withRetry recovers from transient failure without exceeding attempts", async () => {
  let count = 0;
  const value = await withRetry(
    async () => {
      count += 1;
      if (count < 2) throw new Error("transient");
      return "ok";
    },
    { attempts: 3, delayMs: 1 }
  );
  assert.equal(value, "ok");
  assert.equal(count, 2);
});

test("matchesEventKeywords filters Islamic programmes and ignores unrelated posts", () => {
  assert.equal(matchesEventKeywords("JADUAL KULIAH UMUM & DISKUSI DHUHA"), true);
  assert.equal(matchesEventKeywords("Daurah Kitab bersama Ustaz"), true);
  assert.equal(matchesEventKeywords("Notis Penyelenggaraan Sistem Air"), false);
  assert.equal(matchesEventKeywords(null), false);
});

test("parseTelegramChannelHtml extracts post, venue pin, poster, and preserves null startsAt", () => {
  const html = `
    <div class="tgme_widget_message_wrap">
      <div class="tgme_widget_message" data-post="infomaulid/9999">
        <a style="background-image:url('https://cdn.example/poster.jpg')"></a>
        <div class="tgme_widget_message_text">Assalamualaikum<br/>Kuliah Maghrib Perdana<br/>📍Masjid Al-Ikhlas Gombak</div>
        <time datetime="2026-12-19T02:00:00+00:00"></time>
      </div>
    </div>`;
  const items = parseTelegramChannelHtml(html, { channel: "infomaulid", name: "Info Maulid" });
  assert.equal(items.length, 1);
  assert.equal(items[0].sourceType, "telegram_public");
  assert.equal(items[0].sourceUrl, "https://t.me/infomaulid/9999");
  assert.equal(items[0].title, "Kuliah Maghrib Perdana");
  assert.equal(items[0].venueName, "Masjid Al-Ikhlas Gombak");
  assert.equal(items[0].posterUrl, "https://cdn.example/poster.jpg");
  assert.equal(items[0].postedAt, "2026-12-19T10:00:00+08:00");
  assert.equal(items[0].startsAt, null);
  assert.equal(items[0].status, "draft");
});
