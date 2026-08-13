import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseAuthConfigured, getSupabaseAuthConfig } from "@/lib/supabase/config";

const protectedPrefixes = [
  "/dashboard",
  "/admin",
  "/api/progress",
  "/api/quiz",
  "/api/speaking",
  "/api/materials"
] as const;

function isProtectedRoute(request: NextRequest) {
  return protectedPrefixes.some((prefix) =>
    request.nextUrl.pathname === prefix || request.nextUrl.pathname.startsWith(`${prefix}/`)
  );
}

function copyAuthCookies(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));
  return target;
}

async function refreshAuth(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, publishableKey } = getSupabaseAuthConfig();

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      }
    }
  });

  // Keep this call immediately after client creation. It validates and refreshes the JWT.
  const { data, error } = await supabase.auth.getClaims();
  return { response, authenticated: !error && Boolean(data?.claims?.sub) };
}

export default async function proxy(request: NextRequest) {
  if (!isSupabaseAuthConfigured()) {
    if (!isProtectedRoute(request)) return NextResponse.next();
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Aplicação ainda não configurada." },
        { status: 503, headers: { "Cache-Control": "private, no-store" } }
      );
    }
    return NextResponse.redirect(new URL("/access-denied?reason=configuration", request.url));
  }

  const { response, authenticated } = await refreshAuth(request);
  if (!isProtectedRoute(request) || authenticated) return response;

  if (request.nextUrl.pathname.startsWith("/api/")) {
    return copyAuthCookies(
      response,
      NextResponse.json(
        { error: "Não autenticado." },
        { status: 401, headers: { "Cache-Control": "private, no-store" } }
      )
    );
  }

  const signInUrl = new URL("/sign-in", request.url);
  signInUrl.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return copyAuthCookies(response, NextResponse.redirect(signInUrl));
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)"
  ]
};
