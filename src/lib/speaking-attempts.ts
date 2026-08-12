import "server-only";
import type { CourseId } from "@/lib/course-data";
import { getDatabase } from "@/lib/db";

export async function saveSpeakingAttempt({
  userId,
  courseId,
  lessonId,
  recognizedText,
  phraseMatchPercent
}: {
  userId: string;
  courseId: CourseId;
  lessonId: string;
  recognizedText: string;
  phraseMatchPercent: number;
}) {
  const sql = getDatabase();
  await sql`
    INSERT INTO speaking_attempts (
      user_id, course_id, lesson_id, recognized_text, phrase_match_percent, audio_stored
    ) VALUES (
      ${userId}, ${courseId}, ${lessonId}, ${recognizedText}, ${phraseMatchPercent}, FALSE
    )
  `;
}
