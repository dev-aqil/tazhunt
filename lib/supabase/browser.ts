"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

export const hasSupabaseConfig = Boolean(url && key);

let client: SupabaseClient | undefined;

export function getBrowserSupabase(): SupabaseClient {
  if (!url || !key) throw new Error("Supabase is not configured.");
  client ??= createClient(url, key);
  return client;
}
