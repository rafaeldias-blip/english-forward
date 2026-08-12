import { NextResponse } from "next/server";
import { z } from "zod";
import { authorizeApiUser } from "@/lib/access";
import { gradeLessonQuiz, saveAssessmentAttempt } from "@/lib/assessment";
import { courses, findLesson } from "@/lib/course-data";
import { buildLessonQuiz } from "@/lib/lesson-quiz";
import { getLessonResource } from "@/lib/lesson-resources";
import { logger } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  courseId: z.enum(["immersion", "career"]),
  lessonId: z.string().min(1).max(20),
  answers: z.array(z.object({
    questionId: z.string().min(1).max(40),
    selectedOptionId: z.string().min(1).max(40)
  }).strict()).length(4)
}).strict();

function json(body: unknown, status = 200, headers?: HeadersInit) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store", ...headers } });
}

export async function POST(request: Request) {
  const access = await authorizeApiUser();
  if (!access.ok) return json({ error: access.error }, access.status);

  try {
    const rate = await checkRateLimit({ scope: "quiz:submit", subject: access.userId, limit: 10, windowSeconds: 60 });
    if (!rate.allowed) return json({ error: "Limite de tentativas atingido. Aguarde um minuto." }, 429, { "Retry-After": String(rate.retryAfterSeconds) });

    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) return json({ error: "Respostas inválidas." }, 400);
    const { courseId, lessonId, answers } = parsed.data;
    if (!findLesson(courses[courseId], lessonId)) return json({ error: "A aula não pertence a esse curso." }, 400);

    const resource = getLessonResource(lessonId);
    const questions = buildLessonQuiz(resource);
    const uniqueQuestionIds = new Set(answers.map((answer) => answer.questionId));
    const validAnswers = answers.every((answer) => {
      const question = questions.find((item) => item.id === answer.questionId);
      return question?.options.some((option) => option.id === answer.selectedOptionId);
    });
    if (uniqueQuestionIds.size !== questions.length || !validAnswers) return json({ error: "Conjunto de respostas inválido." }, 400);

    const result = gradeLessonQuiz(resource, answers);
    const attemptId = await saveAssessmentAttempt({ userId: access.userId, courseId, lessonId, ...result });
    return json({ score: result.score, correctCount: result.correctCount, questionCount: questions.length, attemptId });
  } catch (error) {
    logger.error("quiz_submit_failed", error, { userId: access.userId });
    return json({ error: "Não foi possível corrigir e salvar o quiz." }, 503);
  }
}
