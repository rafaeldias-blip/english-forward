export function isSupabaseAuthConfigured() {
  return Boolean(
    process.env.AUTH_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_AUTH_SUPABASE_ANON_KEY ||
        process.env.AUTH_SUPABASE_PUBLISHABLE_KEY)
  );
}

export function getSupabaseAuthConfig() {
  const url = process.env.AUTH_SUPABASE_URL;
  const publishableKey =
    process.env.NEXT_PUBLIC_AUTH_SUPABASE_ANON_KEY ||
    process.env.AUTH_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new Error("SUPABASE_AUTH_NOT_CONFIGURED");
  }

  return { url, publishableKey };
}
