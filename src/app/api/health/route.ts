import { getDatabase } from "@/lib/db";
import { logger } from "@/lib/logger";

export async function GET() {
  try {
    const sql = getDatabase();
    await sql`SELECT 1 AS healthy`;
    return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    logger.error("database_healthcheck_failed", error);
    return Response.json({ status: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
