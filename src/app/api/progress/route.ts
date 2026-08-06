import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authorizeApiUser } from "@/lib/access";
import { readProgress, writeProgress } from "@/lib/progress";

const courseIdSchema = z.enum(["immersion", "career"]);
const progressSchema = z.object({
  courseId: courseIdSchema,
  lessonId: z.string().regex(/^[ic]-\d{2}$/),
  completed: z.boolean(),
  positionSeconds: z.number().int().min(0).max(14_400)
}).strict();

function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store, max-age=0" }
  });
}

export async function GET(request: NextRequest) {
  const access = await authorizeApiUser();
  if (!access.ok) return privateJson({ error: access.error }, access.status);

  const parsedCourseId = courseIdSchema.safeParse(request.nextUrl.searchParams.get("courseId"));
  if (!parsedCourseId.success) return privateJson({ error: "Curso inválido." }, 400);

  try {
    const progress = await readProgress(access.userId, parsedCourseId.data);
    return privateJson({ progress });
  } catch {
    return privateJson({ error: "Não foi possível carregar o progresso." }, 503);
  }
}

export async function PUT(request: NextRequest) {
  const access = await authorizeApiUser();
  if (!access.ok) return privateJson({ error: access.error }, access.status);

  let unknownBody: unknown;
  try {
    unknownBody = await request.json();
  } catch {
    return privateJson({ error: "Corpo da requisição inválido." }, 400);
  }

  const parsed = progressSchema.safeParse(unknownBody);
  if (!parsed.success) return privateJson({ error: "Dados de progresso inválidos." }, 400);

  try {
    const progress = await writeProgress(access.userId, parsed.data);
    return privateJson({ progress });
  } catch {
    return privateJson({ error: "Não foi possível salvar o progresso." }, 503);
  }
}
