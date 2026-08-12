import "server-only";
import { getDatabase } from "@/lib/db";

export async function checkRateLimit({
  scope,
  subject,
  limit,
  windowSeconds
}: {
  scope: string;
  subject: string;
  limit: number;
  windowSeconds: number;
}) {
  const sql = getDatabase();
  const rows = await sql`
    INSERT INTO rate_limit_counters (
      scope, subject, window_started_at, request_count, expires_at
    ) VALUES (
      ${scope}, ${subject}, NOW(), 1, NOW() + (${windowSeconds} * INTERVAL '1 second')
    )
    ON CONFLICT (scope, subject) DO UPDATE SET
      window_started_at = CASE
        WHEN rate_limit_counters.expires_at <= NOW() THEN NOW()
        ELSE rate_limit_counters.window_started_at
      END,
      request_count = CASE
        WHEN rate_limit_counters.expires_at <= NOW() THEN 1
        ELSE rate_limit_counters.request_count + 1
      END,
      expires_at = CASE
        WHEN rate_limit_counters.expires_at <= NOW()
          THEN NOW() + (${windowSeconds} * INTERVAL '1 second')
        ELSE rate_limit_counters.expires_at
      END
    RETURNING request_count, expires_at
  `;
  const count = Number(rows[0]?.request_count ?? limit + 1);
  const expiresAt = new Date(String(rows[0]?.expires_at));
  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: Math.max(1, Math.ceil((expiresAt.getTime() - Date.now()) / 1000))
  };
}
