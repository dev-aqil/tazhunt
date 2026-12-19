#!/usr/bin/env node
/**
 * Unified TazHunt public event ingestion runner (issue #18).
 *
 * Features:
 *   - Reads permitted sources from ingestion/sources.json
 *   - Retries transient errors per source without blocking other sources
 *   - Normalizes dates to Asia/Kuala_Lumpur (+08:00), keeps missing fields null
 *   - Matches known venues when unambiguous
 *   - Deduplicates idempotently via sourceHash (local state file + Supabase)
 *   - Always writes status = 'draft' (never auto-publishes or marks verified)
 *   - Records run summary (lastSuccessfulRun, per-source errors)
 *
 * Usage:
 *   node scripts/ingest-events.mjs
 *   node scripts/ingest-events.mjs --out data/ingested-drafts.json --state data/ingestion-state.json
 *   node scripts/ingest-events.mjs --push-supabase
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import {
  deduplicateCandidates,
  fetchFacebookPageGraph,
  fetchFacebookUrlOg,
  fetchTelegramPublicChannel,
  fetchWordpressJson,
  matchKnownVenueId,
  withRetry,
} from "../lib/ingestion.mjs";

function loadEnvLocal(filePath = resolve(process.cwd(), ".env.local")) {
  if (!existsSync(filePath)) return;
  for (const rawLine of readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function parseArgs(argv) {
  const args = {
    config: "ingestion/sources.json",
    out: null,
    state: null,
    pushSupabase: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--config" && argv[i + 1]) args.config = argv[++i];
    else if (arg === "--out" && argv[i + 1]) args.out = argv[++i];
    else if (arg === "--state" && argv[i + 1]) args.state = argv[++i];
    else if (arg === "--push-supabase") args.pushSupabase = true;
  }
  return args;
}

function readJsonIfExists(path, fallback) {
  if (!path || !existsSync(path)) return fallback;
  return JSON.parse(readFileSync(path, "utf8"));
}

function writeJson(path, data) {
  const abs = resolve(process.cwd(), path);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, JSON.stringify(data, null, 2) + "\n", "utf8");
}

async function runSource(source, config, retrievedAt) {
  const retryOpts = {
    attempts: source.retryAttempts ?? config.defaultRetryAttempts ?? 2,
    delayMs: source.retryDelayMs ?? config.defaultRetryDelayMs ?? 500,
  };

  if (source.type === "facebook_url_og") {
    const items = await withRetry(() => fetchFacebookUrlOg(source, retrievedAt), retryOpts);
    return { skipped: false, reason: null, items };
  }
  if (source.type === "facebook_page") {
    return withRetry(() => fetchFacebookPageGraph(source, process.env, retrievedAt), retryOpts);
  }
  if (source.type === "wordpress_json") {
    const items = await withRetry(() => fetchWordpressJson(source, retrievedAt), retryOpts);
    return { skipped: false, reason: null, items };
  }
  if (source.type === "telegram_public") {
    const items = await withRetry(() => fetchTelegramPublicChannel(source, retrievedAt), retryOpts);
    return { skipped: false, reason: null, items };
  }
  return { skipped: true, reason: `Unsupported source type: ${source.type}`, items: [] };
}

async function pushToSupabase(drafts, runSummary) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) {
    throw new Error(
      "Cannot push to Supabase: set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  const { createClient } = await import("@supabase/supabase-js");
  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: venues, error: venueErr } = await supabase
    .from("venues")
    .select("id, name");
  if (venueErr) throw venueErr;

  const { data: existingRows, error: hashErr } = await supabase
    .from("events")
    .select("source_hash")
    .not("source_hash", "is", null);
  if (hashErr) throw hashErr;

  const existingHashes = new Set((existingRows ?? []).map((r) => r.source_hash));
  let inserted = 0;
  let skippedIncomplete = 0;
  let deduplicated = 0;

  for (const item of drafts) {
    if (existingHashes.has(item.sourceHash)) {
      deduplicated += 1;
      continue;
    }
    const venueId = item.venueId || matchKnownVenueId(item.venueName, venues ?? []);
    if (!item.organizationId || !venueId || !item.startsAt || !item.title) {
      // Missing required fields for events table: leave in draft output for human review.
      skippedIncomplete += 1;
      continue;
    }

    const { error: insertErr } = await supabase.from("events").insert({
      organization_id: item.organizationId,
      venue_id: venueId,
      title: item.title,
      speaker: item.speaker,
      topic: item.topic,
      description: item.description,
      starts_at: item.startsAt,
      ends_at: item.endsAt,
      poster_url: item.posterUrl,
      status: "draft",
      source_type: item.sourceType,
      source_url: item.sourceUrl,
      source_hash: item.sourceHash,
      retrieved_at: item.retrievedAt,
    });
    if (insertErr) throw insertErr;
    existingHashes.add(item.sourceHash);
    inserted += 1;
  }

  await supabase.from("ingestion_runs").insert({
    started_at: runSummary.startedAt,
    finished_at: runSummary.finishedAt,
    status: runSummary.status,
    sources_total: runSummary.sourcesTotal,
    sources_succeeded: runSummary.sourcesSucceeded,
    sources_failed: runSummary.sourcesFailed,
    items_discovered: runSummary.itemsDiscovered,
    items_inserted: inserted,
    items_deduplicated: deduplicated,
    errors: runSummary.errors,
  });

  return { inserted, deduplicated, skippedIncomplete };
}

async function main() {
  loadEnvLocal();
  const args = parseArgs(process.argv.slice(2));
  const configPath = resolve(process.cwd(), args.config);
  const config = JSON.parse(readFileSync(configPath, "utf8"));

  const startedAt = new Date().toISOString();
  const enabledSources = (config.sources ?? []).filter((s) => s.enabled !== false);
  const priorState = readJsonIfExists(args.state ? resolve(process.cwd(), args.state) : null, {
    lastSuccessfulRun: null,
    seenHashes: [],
    drafts: [],
  });

  const discovered = [];
  const errors = [];
  const skipped = [];
  let sourcesSucceeded = 0;

  for (const source of enabledSources) {
    try {
      const result = await runSource(source, config, startedAt);
      if (result.skipped) {
        skipped.push({ sourceId: source.id, reason: result.reason });
      } else {
        sourcesSucceeded += 1;
        discovered.push(...result.items);
      }
    } catch (err) {
      errors.push({
        sourceId: source.id,
        sourceName: source.name,
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const { unique: newDrafts, deduplicated } = deduplicateCandidates(
    discovered,
    new Set(priorState.seenHashes ?? [])
  );

  const finishedAt = new Date().toISOString();
  let status = "succeeded";
  if (errors.length > 0 && sourcesSucceeded === 0) status = "failed";
  else if (errors.length > 0) status = "partial";

  const summary = {
    startedAt,
    finishedAt,
    status,
    lastSuccessfulRun: status === "failed" ? priorState.lastSuccessfulRun : finishedAt,
    sourcesTotal: enabledSources.length,
    sourcesSucceeded,
    sourcesSkipped: skipped.length,
    sourcesFailed: errors.length,
    itemsDiscovered: discovered.length,
    itemsNew: newDrafts.length,
    itemsDeduplicated: deduplicated,
    skipped,
    errors,
  };

  if (args.pushSupabase) {
    summary.supabase = await pushToSupabase(newDrafts, summary);
  }

  if (args.state) {
    const mergedDrafts = [...(priorState.drafts ?? []), ...newDrafts];
    const mergedHashes = Array.from(
      new Set([...(priorState.seenHashes ?? []), ...newDrafts.map((d) => d.sourceHash)])
    );
    writeJson(args.state, {
      lastSuccessfulRun: summary.lastSuccessfulRun,
      seenHashes: mergedHashes,
      drafts: mergedDrafts,
    });
  }

  const output = { summary, drafts: newDrafts };
  if (args.out) {
    writeJson(args.out, output);
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(JSON.stringify(output, null, 2));
  }

  if (status === "failed") {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
