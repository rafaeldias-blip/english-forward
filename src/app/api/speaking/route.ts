import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeApiUser } from "@/lib/access";
import { courses, findLesson } from "@/lib/course-data";
import { getLessonResource } from "@/lib/lesson-resources";
import { logger } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";
import { saveSpeakingAttempt } from "@/lib/speaking-attempts";
import { calculatePhraseMatch } from "@/lib/speaking-match";

const bodySchema = z.object({
  courseId: z.enum(["immersion", "career"]),
  lessonId: z.string().min(1).max(20),
  recognizedText: z.string().trim().min(1).max(500)
}).strict();

function json(body: unknown, status = 200, headers?: HeadersInit) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store", ...headers } });
}

export async function POST(request: Request) {
  const access = await authorizeApiUser();
  if (!access.ok) return json({ error: access.error }, access.status);

  try {
    const rate = await checkRateLimit({ scope: "speaking:submit", subject: access.userId, limit: 20, windowSeconds: 60 });
    if (!rate.allowed) return json({ error: "Muitas comparações. Aguarde um minuto." }, 429, { "Retry-After": String(rate.retryAfterSeconds) });
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) return json({ error: "Tentativa inválida." }, 400);

    const { courseId, lessonId, recognizedText } = parsed.data;
    if (!findLesson(courses[courseId], lessonId)) return json({ error: "A aula não pertence a esse curso." }, 400);
    const score = calculatePhraseMatch(recognizedText, getLessonResource(lessonId).speaking.target);
    await saveSpeakingAttempt({ userId: access.userId, courseId, lessonId, recognizedText, phraseMatchPercent: score });
    return json({ phraseMatchPercent: score });
  } catch (error) {
    logger.error("speaking_attempt_failed", error, { userId: access.userId });
    return json({ error: "Não foi possível salvar a comparação." }, 503);
  }
}
