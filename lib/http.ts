import { NextResponse } from "next/server";
import type { ApiResponse } from "./contracts";
import { SupabaseConfigError } from "./supabase/server";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json<ApiResponse<T>>({ data, error: null }, { status });
}

export function fail(code: string, message: string, status: number) {
  return NextResponse.json<ApiResponse<never>>(
    { data: null, error: { code, message } },
    { status }
  );
}

export function handleUnexpectedError(error: unknown) {
  if (error instanceof SupabaseConfigError) {
    return fail("BACKEND_NOT_CONFIGURED", error.message, 500);
  }
  console.error("[tazhunt-api]", error);
  return fail("INTERNAL_ERROR", "An unexpected server error occurred.", 500);
}
