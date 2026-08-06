import "server-only";
import { neon } from "@neondatabase/serverless";
import type { CourseId } from "@/lib/course-data";

export type StoredProgress = {
  courseId: CourseId;
  lessonId: string;
  completed: boolean;
  positionSeconds: number;
};

let schemaPromise: Promise<void> | null = null;

function getSql() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) return null;
  return neon(databaseUrl);
}

async function initializeSchema() {
  const sql = getSql();
  if (!sql) return;

  await sql`
    CREATE TABLE IF NOT EXISTS course_progress (
      user_id TEXT NOT NULL,
      course_id TEXT NOT NULL CHECK (course_id IN ('immersion', 'career')),
      lesson_id TEXT NOT NULL,
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      position_seconds INTEGER NOT NULL DEFAULT 0 CHECK (position_seconds >= 0),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (user_id, course_id)
    )
  `;
}

async function prepareProgressSchema() {
  if (!getSql()) return;

  if (!schemaPromise) {
    schemaPromise = initializeSchema().catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }

  await schemaPromise;
}

export async function readProgress(userId: string, courseId: CourseId) {
  const sql = getSql();
  if (!sql) return null;

  await prepareProgressSchema();

  const rows = await sql`
    SELECT course_id, lesson_id, completed, position_seconds
    FROM course_progress
    WHERE user_id = ${userId} AND course_id = ${courseId}
    LIMIT 1
  `;

  const row = rows[0];
  if (!row) return null;

  return {
    courseId: row.course_id as CourseId,
    lessonId: String(row.lesson_id),
    completed: Boolean(row.completed),
    positionSeconds: Number(row.position_seconds)
  } satisfies StoredProgress;
}

export async function writeProgress(userId: string, progress: StoredProgress) {
  const sql = getSql();
  if (!sql) {
    throw new Error("DATABASE_URL não configurada.");
  }

  await prepareProgressSchema();

  await sql`
    INSERT INTO course_progress (
      user_id,
      course_id,
      lesson_id,
      completed,
      position_seconds,
      updated_at
    ) VALUES (
      ${userId},
      ${progress.courseId},
      ${progress.lessonId},
      ${progress.completed},
      ${progress.positionSeconds},
      NOW()
    )
    ON CONFLICT (user_id, course_id)
    DO UPDATE SET
      lesson_id = EXCLUDED.lesson_id,
      completed = EXCLUDED.completed,
      position_seconds = EXCLUDED.position_seconds,
      updated_at = NOW()
  `;

  return progress;
}
