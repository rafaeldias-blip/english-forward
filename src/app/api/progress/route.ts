import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authorizeApiUser } from "@/lib/access";
import { courses, findLesson } from "@/lib/course-data";
import { logger } from "@/lib/logger";
import { readProgress, writeProgress } from "@/lib/progress";
import { checkRateLimit } from "@/lib/rate-limit";

const courseIdSchema = z.enum(["immersion", "career"]);
const progressSchema = z.object({
  courseId: courseIdSchema,
  lessonId: z.string().min(1).max(20),
  completed: z.boolean(),
  positionSeconds: z.number().int().min(0),
  studySeconds: z.number().int().min(0).max(300).default(0)
}).strict();

function privateJson(body: unknown, status = 200, headers?: HeadersInit) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store, max-age=0", ...headers }
  });
}

async function limit(userId: string, operation: string, maximum: number) {
  return checkRateLimit({ scope: `progress:${operation}`, subject: userId, limit: maximum, windowSeconds: 60 });
}

export async function GET(request: NextRequest) {
  const access = await authorizeApiUser();
  if (!access.ok) return privateJson({ error: access.error }, access.status);

  try {
    const rate = await limit(access.userId, "read", 60);
    if (!rate.allowed) return privateJson({ error: "Muitas solicitações. Aguarde um instante." }, 429, { "Retry-After": String(rate.retryAfterSeconds) });

    const parsedCourseId = courseIdSchema.safeParse(request.nextUrl.searchParams.get("courseId"));
    if (!parsedCourseId.success) return privateJson({ error: "Curso inválido." }, 400);
    const progress = await readProgress(access.userId, parsedCourseId.data);
    return privateJson({ progress });
  } catch (error) {
    logger.error("progress_read_failed", error, { userId: access.userId });
    return privateJson({ error: "Não foi possível carregar o progresso." }, 503);
  }
}

export async function PUT(request: NextRequest) {
  const access = await authorizeApiUser();
  if (!access.ok) return privateJson({ error: access.error }, access.status);

  try {
    const rate = await limit(access.userId, "write", 30);
    if (!rate.allowed) return privateJson({ error: "Muitas atualizações. Aguarde um instante." }, 429, { "Retry-After": String(rate.retryAfterSeconds) });

    let unknownBody: unknown;
    try {
      unknownBody = await request.json();
    } catch {
      return privateJson({ error: "Corpo da requisição inválido." }, 400);
    }
    const parsed = progressSchema.safeParse(unknownBody);
    if (!parsed.success) return privateJson({ error: "Dados de progresso inválidos." }, 400);

    const { studySeconds, ...progressInput } = parsed.data;
    const lesson = findLesson(courses[progressInput.courseId], progressInput.lessonId);
    if (!lesson) return privateJson({ error: "A aula não existe ou não pertence a esse curso." }, 400);
    if (progressInput.positionSeconds > lesson.durationMinutes * 60) {
      return privateJson({ error: "A posição excede a duração da aula." }, 400);
    }

    const progress = await writeProgress(access.userId, progressInput, studySeconds);
    return privateJson({ progress });
  } catch (error) {
    if (error instanceof Error && error.message === "LESSON_PREREQUISITES_REQUIRED") {
      return privateJson({ error: "Conclua as aulas anteriores antes de avançar." }, 409);
    }
    logger.error("progress_write_failed", error, { userId: access.userId });
    return privateJson({ error: "Não foi possível salvar o progresso." }, 503);
  }
}
