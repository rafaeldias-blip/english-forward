import "server-only";
import type { CourseId } from "@/lib/course-data";
import type { QuizAnswer } from "@/lib/lesson-quiz";
import type { LessonResource } from "@/lib/lesson-resources";
import { getDatabase } from "@/lib/db";

const correctOptions: Record<string, string> = {
  "meaning-0": "v-0",
  "example-1": "v-1",
  "meaning-2": "v-2",
  "example-0": "v-0"
};

export function gradeLessonQuiz(resource: LessonResource, answers: QuizAnswer[]) {
  void resource;
  const graded = answers.map((answer) => ({
    ...answer,
    correct: correctOptions[answer.questionId] === answer.selectedOptionId
  }));
  const correctCount = graded.filter((answer) => answer.correct).length;
  return {
    answers: graded,
    correctCount,
    score: Math.round((correctCount / Object.keys(correctOptions).length) * 100)
  };
}

export async function saveAssessmentAttempt({
  userId,
  courseId,
  lessonId,
  answers,
  correctCount,
  score
}: {
  userId: string;
  courseId: CourseId;
  lessonId: string;
  answers: Array<QuizAnswer & { correct: boolean }>;
  correctCount: number;
  score: number;
}) {
  const sql = getDatabase();
  const serializedAnswers = JSON.stringify(answers.map((answer) => ({
    question_id: answer.questionId,
    selected_option_id: answer.selectedOptionId,
    correct: answer.correct
  })));
  const rows = await sql`
    WITH new_attempt AS (
      INSERT INTO assessment_attempts (
        user_id, course_id, lesson_id, question_count, correct_count, score
      ) VALUES (
        ${userId}, ${courseId}, ${lessonId}, ${answers.length}, ${correctCount}, ${score}
      )
      RETURNING id
    ), parsed_answers AS (
      SELECT *
      FROM jsonb_to_recordset(${serializedAnswers}::jsonb)
        AS answer(question_id TEXT, selected_option_id TEXT, correct BOOLEAN)
    )
    INSERT INTO assessment_answers (attempt_id, question_id, selected_option_id, correct)
    SELECT new_attempt.id, parsed_answers.question_id, parsed_answers.selected_option_id, parsed_answers.correct
    FROM new_attempt CROSS JOIN parsed_answers
    RETURNING attempt_id
  `;
  return String(rows[0]?.attempt_id ?? "");
}
