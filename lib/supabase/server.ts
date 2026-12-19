import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";

export class SupabaseConfigError extends Error {
  constructor(message = "Supabase environment variables are not configured.") {
    super(message);
    this.name = "SupabaseConfigError";
  }
}

export function getSupabaseConfig(): { url: string; publishableKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !publishableKey) {
    throw new SupabaseConfigError(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
    );
  }
  return { url, publishableKey };
}

/** Extract bearer access token from Authorization header (or sb-access-token cookie fallback). */
export function extractAccessToken(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookieToken = request.cookies.get("sb-access-token")?.value?.trim();
  return cookieToken || null;
}

/** Create a per-request Supabase client scoped to the caller's JWT (if present) so RLS applies. */
export function createRequestSupabaseClient(accessToken?: string | null): SupabaseClient {
  const { url, publishableKey } = getSupabaseConfig();
  return createClient(url, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: accessToken
      ? { headers: { Authorization: `Bearer ${accessToken}` } }
      : undefined,
  });
}

export async function requireAuthenticatedUser(
  request: NextRequest
): Promise<{ supabase: SupabaseClient; user: User } | { error: "UNAUTHENTICATED" }> {
  const token = extractAccessToken(request);
  if (!token) return { error: "UNAUTHENTICATED" };
  const supabase = createRequestSupabaseClient(token);
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return { error: "UNAUTHENTICATED" };
  return { supabase, user: data.user };
}
