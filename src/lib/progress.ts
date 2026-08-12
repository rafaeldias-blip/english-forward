import "server-only";
import type { CourseId } from "@/lib/course-data";
import { courses, findLesson, getCourseLessons, getFirstLesson } from "@/lib/course-data";
import { getDatabase } from "@/lib/db";
import { calculateStudyStreak } from "@/lib/study-streak";

export type StoredProgress = {
  courseId: CourseId;
  lessonId: string;
  completed: boolean;
  positionSeconds: number;
};

export type CourseProgressSnapshot = {
  courseId: CourseId;
  currentLessonId: string;
  completedLessonIds: string[];
  positionSeconds: number;
  currentStreakDays: number;
  longestStreakDays: number;
  totalStudySeconds: number;
};

export async function readProgress(userId: string, courseId: CourseId): Promise<CourseProgressSnapshot> {
  const sql = getDatabase();
  const course = courses[courseId];
  const firstLesson = getFirstLesson(course);

  await sql`
    INSERT INTO course_enrollments (user_id, course_id, last_lesson_id)
    VALUES (${userId}, ${courseId}, ${firstLesson.id})
    ON CONFLICT (user_id, course_id) DO NOTHING
  `;

  const [enrollmentRows, progressRows, sessionRows] = await Promise.all([
    sql`
      SELECT last_lesson_id
      FROM course_enrollments
      WHERE user_id = ${userId} AND course_id = ${courseId}
      LIMIT 1
    `,
    sql`
      SELECT lesson_id, completed, position_seconds
      FROM lesson_progress
      WHERE user_id = ${userId} AND course_id = ${courseId}
      ORDER BY last_studied_at DESC
    `,
    sql`
      SELECT
        (started_at AT TIME ZONE 'America/Fortaleza')::date::text AS study_date,
        SUM(duration_seconds)::int AS duration_seconds
      FROM study_sessions
      WHERE user_id = ${userId}
      GROUP BY study_date
      ORDER BY study_date DESC
    `
  ]);

  const storedLessonId = String(enrollmentRows[0]?.last_lesson_id ?? "");
  const currentLesson = findLesson(course, storedLessonId) ?? firstLesson;
  const currentRow = progressRows.find((row) => String(row.lesson_id) === currentLesson.id);
  const streak = calculateStudyStreak(sessionRows.map((row) => String(row.study_date)));

  return {
    courseId,
    currentLessonId: currentLesson.id,
    completedLessonIds: progressRows.filter((row) => Boolean(row.completed)).map((row) => String(row.lesson_id)),
    positionSeconds: Number(currentRow?.position_seconds ?? 0),
    currentStreakDays: streak.current,
    longestStreakDays: streak.longest,
    totalStudySeconds: sessionRows.reduce((total, row) => total + Number(row.duration_seconds ?? 0), 0)
  };
}

export async function writeProgress(
  userId: string,
  progress: StoredProgress,
  studySeconds = 0
) {
  const sql = getDatabase();
  const lesson = findLesson(courses[progress.courseId], progress.lessonId);
  if (!lesson) throw new Error("LESSON_NOT_IN_COURSE");

  const prerequisiteCount = lesson.number - 1;
  const courseLessons = getCourseLessons(courses[progress.courseId]);
  const nextLessonId = progress.completed
    ? courseLessons[courseLessons.findIndex((item) => item.id === lesson.id) + 1]?.id ?? lesson.id
    : lesson.id;
  const lockKey = `progress:${userId}:${progress.courseId}`;
  const [, progressRows] = await sql.transaction((tx) => [
    tx`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`,
    tx`
      INSERT INTO lesson_progress (
        user_id, course_id, lesson_id, completed, position_seconds,
        first_started_at, last_studied_at, completed_at
      )
      SELECT
        ${userId}, ${progress.courseId}, ${progress.lessonId}, ${progress.completed},
        ${progress.positionSeconds}, NOW(), NOW(),
        CASE WHEN ${progress.completed} THEN NOW() ELSE NULL END
      WHERE ${!progress.completed} OR (
        SELECT COUNT(*)::int
        FROM lesson_progress
        WHERE user_id = ${userId} AND course_id = ${progress.courseId} AND completed = TRUE
      ) >= ${prerequisiteCount}
      ON CONFLICT (user_id, course_id, lesson_id) DO UPDATE SET
        completed = lesson_progress.completed OR EXCLUDED.completed,
        position_seconds = GREATEST(lesson_progress.position_seconds, EXCLUDED.position_seconds),
        last_studied_at = NOW(),
        completed_at = COALESCE(lesson_progress.completed_at, EXCLUDED.completed_at)
      RETURNING course_id, lesson_id, completed, position_seconds
    `,
    tx`
      UPDATE course_enrollments
      SET last_lesson_id = ${nextLessonId}, updated_at = NOW()
      WHERE user_id = ${userId} AND course_id = ${progress.courseId}
        AND EXISTS (
          SELECT 1 FROM lesson_progress
          WHERE user_id = ${userId} AND course_id = ${progress.courseId} AND lesson_id = ${progress.lessonId}
        )
    `,
    tx`
      INSERT INTO study_sessions (user_id, course_id, lesson_id, duration_seconds, started_at, ended_at)
      SELECT ${userId}, ${progress.courseId}, ${progress.lessonId}, ${studySeconds},
        NOW() - (${studySeconds} * INTERVAL '1 second'), NOW()
      WHERE ${studySeconds} > 0
    `
  ]);

  const row = progressRows[0];
  if (!row) throw new Error("LESSON_PREREQUISITES_REQUIRED");
  return {
    courseId: row.course_id as CourseId,
    lessonId: String(row.lesson_id),
    completed: Boolean(row.completed),
    positionSeconds: Number(row.position_seconds)
  } satisfies StoredProgress;
}
