import { NextResponse, type NextRequest } from "next/server";
import { getSafeRedirect } from "@/lib/safe-redirect";
import { isSupabaseAuthConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = getSafeRedirect(request.nextUrl.searchParams.get("next"));
  const providerError = request.nextUrl.searchParams.get("error");

  if (providerError) {
    console.warn("[auth/callback] provider rejected authentication", {
      error: providerError
    });
    return NextResponse.redirect(new URL("/sign-in?error=oauth", request.url));
  }

  if (isSupabaseAuthConfigured() && code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, request.url));
    console.warn("[auth/callback] code exchange failed", {
      error: error.code,
      status: error.status
    });
  }

  return NextResponse.redirect(new URL("/sign-in?error=confirmation", request.url));
}
