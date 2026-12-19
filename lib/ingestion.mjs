import { createHash } from "node:crypto";

const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

const MYT_OFFSET_MINUTES = 8 * 60;

export function sha256(input) {
  return createHash("sha256").update(input).digest("hex");
}

export function decodeHtmlEntities(str) {
  return str
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&([a-zA-Z]+);/g, (m, name) => NAMED_ENTITIES[name] ?? m);
}

/**
 * Normalize an ISO/date-like timestamp to ISO 8601 with explicit +08:00 (Asia/Kuala_Lumpur).
 * Returns null if missing or invalid (never fabricates timestamps).
 */
export function normalizeToMalaysiaIso(raw) {
  if (!raw || typeof raw !== "string") return null;
  const ms = Date.parse(raw);
  if (Number.isNaN(ms)) return null;
  const shifted = new Date(ms + MYT_OFFSET_MINUTES * 60 * 1000);
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}` +
    `T${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}:${pad(shifted.getUTCSeconds())}+08:00`
  );
}

/** Normalize text for dedupe/venue matching. */
export function normalizeKey(str) {
  if (!str || typeof str !== "string") return "";
  return str
    .toLowerCase()
    .replace(/\[demo\]/g, "")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Compute deterministic dedupe hash from source identifier when available,
 * falling back to normalized title + Malaysia date + venue.
 */
export function computeSourceHash(item) {
  if (item.sourceId) {
    return sha256(`${item.sourceType}:${item.sourceId}`);
  }
  if (item.sourceUrl) {
    return sha256(`${item.sourceType}:${item.sourceUrl}`);
  }
  const datePart = item.startsAt ? item.startsAt.slice(0, 10) : "";
  return sha256(
    `${item.sourceType}:${normalizeKey(item.title)}:${datePart}:${normalizeKey(item.venueName)}`
  );
}

/**
 * Match a candidate's venueName against known venues strictly (exact normalized match
 * or unambiguous substring match). Returns venue.id or null.
 */
export function matchKnownVenueId(venueName, knownVenues) {
  const target = normalizeKey(venueName);
  if (!target || !Array.isArray(knownVenues) || knownVenues.length === 0) return null;

  const exact = knownVenues.filter((v) => normalizeKey(v.name) === target);
  if (exact.length === 1) return exact[0].id;

  const partial = knownVenues.filter((v) => {
    const vn = normalizeKey(v.name);
    return vn.length >= 6 && (vn.includes(target) || target.includes(vn));
  });
  return partial.length === 1 ? partial[0].id : null;
}

/** Deduplicate an array of candidate items by sourceHash while preserving first-seen order. */
export function deduplicateCandidates(items, existingHashes = new Set()) {
  const seen = new Set(existingHashes);
  const unique = [];
  let deduplicated = 0;

  for (const raw of items) {
    const sourceHash = raw.sourceHash || computeSourceHash(raw);
    if (seen.has(sourceHash)) {
      deduplicated += 1;
      continue;
    }
    seen.add(sourceHash);
    unique.push({ ...raw, sourceHash, status: "draft" });
  }

  return { unique, deduplicated };
}

/** Retry an async operation on transient errors without crashing other sources. */
export async function withRetry(fn, { attempts = 2, delayMs = 500 } = {}) {
  let lastError;
  for (let i = 1; i <= attempts; i += 1) {
    try {
      return await fn(i);
    } catch (err) {
      lastError = err;
      if (i < attempts) {
        await new Promise((resolve) => setTimeout(resolve, delayMs * i));
      }
    }
  }
  throw lastError;
}

export function getMetaProperty(html, property) {
  const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<meta[^>]+property=["']${escaped}["'][^>]+content=["']([^"']*)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+property=["']${escaped}["']`, "i"),
  ];
  for (const re of patterns) {
    const match = html.match(re);
    if (match) return decodeHtmlEntities(match[1]).trim() || null;
  }
  return null;
}

export function isAllowedFacebookUrl(raw) {
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
  const host = parsed.hostname.toLowerCase();
  return host === "facebook.com" || host.endsWith(".facebook.com") || host === "fb.watch";
}

const GREETING_LINE_RE = /^(assalamualaikum|salam\s+sejahtera|bismillah)/i;

function extractTitleFromDescription(description) {
  if (!description) return null;
  const lines = description
    .normalize("NFKC")
    .split(/\r?\n|\s{2,}/)
    .map((line) => line.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}\)\]]+$/gu, "").trim())
    .filter(Boolean);
  const candidate = lines.find((line) => !GREETING_LINE_RE.test(line)) || lines[0] || "";
  return candidate ? candidate.slice(0, 120) : null;
}

/** Fetch a single public Facebook post using standard OpenGraph metadata. */
export async function fetchFacebookUrlOg(source, retrievedAt = new Date().toISOString()) {
  if (!isAllowedFacebookUrl(source.url)) {
    throw new Error(`Invalid Facebook URL for source "${source.id}".`);
  }

  const res = await fetch(source.url, {
    redirect: "follow",
    headers: { "Accept-Language": "ms,en;q=0.9" },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${source.url}`);
  }

  const html = await res.text();
  const ogTitle = getMetaProperty(html, "og:title");
  const ogDescription = getMetaProperty(html, "og:description");
  const ogImage = getMetaProperty(html, "og:image");
  const ogUrl = getMetaProperty(html, "og:url") || source.url;

  if (!ogTitle && !ogDescription && !ogImage) {
    throw new Error("No public OpenGraph metadata found (post may be private or require login).");
  }

  const item = {
    sourceId: null,
    sourceType: "facebook_url_og",
    sourceName: source.name,
    sourceUrl: ogUrl,
    retrievedAt,
    status: "draft",
    organizationId: source.organizationId ?? null,
    title: extractTitleFromDescription(ogDescription) || ogTitle,
    speaker: null,
    topic: null,
    description: ogDescription,
    startsAt: null,
    endsAt: null,
    venueName: ogTitle,
    venueId: null,
    posterUrl: ogImage,
  };
  return [{ ...item, sourceHash: computeSourceHash(item) }];
}

async function fetchGraphEdge(baseUrl, edge, fields, token) {
  const url = `${baseUrl}/${edge}?fields=${encodeURIComponent(fields)}&access_token=${encodeURIComponent(token)}`;
  const res = await fetch(url);
  const body = await res.json();
  if (!res.ok || body.error) {
    const msg = body?.error?.message || `HTTP ${res.status}`;
    throw new Error(`Graph API ${edge} failed: ${msg}`);
  }
  return Array.isArray(body.data) ? body.data : [];
}

/** Fetch events and posts from a managed Facebook Page via the official Meta Graph API. */
export async function fetchFacebookPageGraph(source, env = process.env, retrievedAt = new Date().toISOString()) {
  const pageId = env[source.pageIdEnv || "META_PAGE_ID"]?.trim();
  const token = env[source.tokenEnv || "META_PAGE_ACCESS_TOKEN"]?.trim();
  const version = env[source.graphVersionEnv || "META_GRAPH_VERSION"]?.trim() || "v27.0";

  if (!pageId || !token) {
    return { skipped: true, reason: `Missing ${source.pageIdEnv || "META_PAGE_ID"} or ${source.tokenEnv || "META_PAGE_ACCESS_TOKEN"}.`, items: [] };
  }

  const baseUrl = `https://graph.facebook.com/${version}/${pageId}`;
  const [events, posts] = await Promise.all([
    fetchGraphEdge(baseUrl, "events", "id,name,description,start_time,end_time,place,cover", token),
    fetchGraphEdge(baseUrl, "posts", "id,message,created_time,permalink_url,full_picture", token),
  ]);

  const items = [];
  for (const ev of events) {
    const item = {
      sourceId: `event:${ev.id}`,
      sourceType: "facebook_page",
      sourceName: source.name,
      sourceUrl: `https://www.facebook.com/events/${ev.id}`,
      retrievedAt,
      status: "draft",
      organizationId: source.organizationId ?? null,
      title: ev.name?.trim() || null,
      speaker: null,
      topic: null,
      description: ev.description?.trim() || null,
      startsAt: normalizeToMalaysiaIso(ev.start_time),
      endsAt: normalizeToMalaysiaIso(ev.end_time),
      venueName: ev.place?.name?.trim() || null,
      venueId: null,
      posterUrl: ev.cover?.source || null,
    };
    items.push({ ...item, sourceHash: computeSourceHash(item) });
  }

  for (const post of posts) {
    const message = post.message?.trim() || null;
    const item = {
      sourceId: `post:${post.id}`,
      sourceType: "facebook_page",
      sourceName: source.name,
      sourceUrl: post.permalink_url || `https://www.facebook.com/${post.id}`,
      retrievedAt,
      status: "draft",
      organizationId: source.organizationId ?? null,
      title: extractTitleFromDescription(message),
      speaker: null,
      topic: null,
      description: message,
      startsAt: null,
      endsAt: null,
      venueName: null,
      venueId: null,
      posterUrl: post.full_picture || null,
    };
    items.push({ ...item, sourceHash: computeSourceHash(item) });
  }

  return { skipped: false, reason: null, items };
}

const DEFAULT_EVENT_KEYWORDS = [
  "kuliah",
  "tazkirah",
  "ceramah",
  "majlis",
  "kelas",
  "daurah",
  "diskusi",
  "wacana",
  "tafsir",
  "forum",
  "bengkel",
  "dhuha",
  "maghrib",
  "subuh",
  "isyak",
];

function stripHtml(html) {
  if (!html || typeof html !== "string") return null;
  const text = decodeHtmlEntities(html.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
  return text || null;
}

export function matchesEventKeywords(text, keywords = DEFAULT_EVENT_KEYWORDS) {
  if (!text) return false;
  const lower = text.toLowerCase();
  return keywords.some((kw) => lower.includes(kw.toLowerCase()));
}

/**
 * Fetch public posts from an official mosque/surau WordPress REST API endpoint
 * (`/wp-json/wp/v2/posts?_embed=1&per_page=10`) and filter by Islamic event keywords.
 */
export async function fetchWordpressJson(source, retrievedAt = new Date().toISOString()) {
  const res = await fetch(source.url, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${source.url}`);
  }
  const posts = await res.json();
  if (!Array.isArray(posts)) {
    throw new Error(`Expected JSON array from ${source.url}`);
  }

  const keywords = Array.isArray(source.keywords) && source.keywords.length > 0
    ? source.keywords
    : DEFAULT_EVENT_KEYWORDS;

  const items = [];
  for (const post of posts) {
    const title = stripHtml(post.title?.rendered);
    const description = stripHtml(post.excerpt?.rendered) || stripHtml(post.content?.rendered);
    if (!matchesEventKeywords(`${title ?? ""} ${description ?? ""}`, keywords)) {
      continue;
    }

    const posterUrl = post._embedded?.["wp:featuredmedia"]?.[0]?.source_url || null;
    const item = {
      sourceId: `${source.id}:${post.id}`,
      sourceType: "wordpress_json",
      sourceName: source.name,
      sourceUrl: post.link || source.url,
      retrievedAt,
      status: "draft",
      organizationId: source.organizationId ?? null,
      title,
      speaker: null,
      topic: null,
      description,
      startsAt: null, // Post publish date is NOT the lecture start time; never fabricate.
      endsAt: null,
      venueName: source.venueName ?? null,
      venueId: null,
      posterUrl,
      postedAt: normalizeToMalaysiaIso(post.date_gmt ? `${post.date_gmt}Z` : post.date),
    };
    items.push({ ...item, sourceHash: computeSourceHash(item) });
  }

  return items;
}

/**
 * Parse a public Telegram channel preview HTML (`https://t.me/s/<channel>`)
 * into normalized draft candidates. Preserves missing fields as null.
 */
export function parseTelegramChannelHtml(html, source, retrievedAt = new Date().toISOString()) {
  if (!html || typeof html !== "string") return [];
  const chunks = html.split("tgme_widget_message_wrap").slice(1);
  const channel = String(source.channel || "").replace(/^@/, "").trim();
  const items = [];

  for (const chunk of chunks) {
    const postId = chunk.match(/data-post="([^"]+)"/)?.[1] || null;
    if (!postId) continue;

    const rawTextMatch = chunk.match(/<div class="tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/);
    const description = rawTextMatch
      ? decodeHtmlEntities(rawTextMatch[1].replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, ""))
          .replace(/\r/g, "")
          .trim() || null
      : null;

    const posterUrl =
      chunk.match(/background-image:url\(['"]?([^'")]+)['"]?\)/)?.[1] || null;
    const datetimeRaw = chunk.match(/datetime="([^"]+)"/)?.[1] || null;

    // Extract venue line if marked with location pin emoji (common in Malaysian flyers).
    const venueMatch = description?.match(/📍\s*([^\n]+)/);
    const venueName = venueMatch ? venueMatch[1].trim() : null;

    // Skip empty service/media-less messages.
    if (!description && !posterUrl) continue;

    // Optional keyword filter per channel (drops ad/promo posts when configured).
    if (Array.isArray(source.keywords) && source.keywords.length > 0) {
      if (!matchesEventKeywords(description, source.keywords)) continue;
    }

    const item = {
      sourceId: postId,
      sourceType: "telegram_public",
      sourceName: source.name || `Telegram @${channel}`,
      sourceUrl: `https://t.me/${postId}`,
      retrievedAt,
      status: "draft",
      organizationId: source.organizationId ?? null,
      title: extractTitleFromDescription(description),
      speaker: null,
      topic: null,
      description,
      startsAt: null, // Posted time is NOT event start time; never fabricate.
      endsAt: null,
      venueName,
      venueId: null,
      posterUrl,
      postedAt: normalizeToMalaysiaIso(datetimeRaw),
    };
    items.push({ ...item, sourceHash: computeSourceHash(item) });
  }

  return items;
}

/** Fetch public posts from `https://t.me/s/<channel>` with no login or API key. */
export async function fetchTelegramPublicChannel(source, retrievedAt = new Date().toISOString()) {
  const channel = String(source.channel || "").replace(/^@/, "").trim();
  if (!/^[A-Za-z0-9_]{3,64}$/.test(channel)) {
    throw new Error(`Invalid Telegram channel username for source "${source.id}".`);
  }

  const url = `https://t.me/s/${encodeURIComponent(channel)}`;
  const res = await fetch(url, {
    headers: { "Accept-Language": "ms,en;q=0.9" },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  const html = await res.text();
  return parseTelegramChannelHtml(html, { ...source, channel }, retrievedAt);
}
