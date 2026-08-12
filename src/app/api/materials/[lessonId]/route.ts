import { readFile } from "node:fs/promises";
import path from "node:path";
import { authorizeApiUser } from "@/lib/access";
import { getCourseIdForLesson } from "@/lib/course-data";
import { logger } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ lessonId: string }> }) {
  const access = await authorizeApiUser();
  if (!access.ok) return Response.json({ error: access.error }, { status: access.status, headers: { "Cache-Control": "private, no-store" } });

  try {
    const rate = await checkRateLimit({ scope: "materials:read", subject: access.userId, limit: 60, windowSeconds: 60 });
    if (!rate.allowed) return Response.json({ error: "Muitas solicitações." }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });

    const { lessonId } = await params;
    if (!getCourseIdForLesson(lessonId)) return Response.json({ error: "Material não encontrado." }, { status: 404 });
    const filePath = path.join(process.cwd(), "private", "course-materials", `${lessonId}.pdf`);
    const file = await readFile(filePath);
    return new Response(file, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="english-forward-${lessonId}.pdf"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error) {
    logger.error("material_read_failed", error, { userId: access.userId });
    return Response.json({ error: "Material indisponível." }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }
}
