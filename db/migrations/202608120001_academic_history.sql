BEGIN;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE,
  first_name TEXT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('admin', 'student')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS course_access_members (
  email TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('admin', 'student')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS course_enrollments (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL CHECK (course_id IN ('immersion', 'career')),
  last_lesson_id TEXT,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, course_id)
);

CREATE TABLE IF NOT EXISTS lesson_progress (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL CHECK (course_id IN ('immersion', 'career')),
  lesson_id TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  position_seconds INTEGER NOT NULL DEFAULT 0 CHECK (position_seconds >= 0),
  first_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_studied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  PRIMARY KEY (user_id, course_id, lesson_id),
  FOREIGN KEY (user_id, course_id) REFERENCES course_enrollments(user_id, course_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS study_sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL CHECK (course_id IN ('immersion', 'career')),
  lesson_id TEXT NOT NULL,
  duration_seconds INTEGER NOT NULL CHECK (duration_seconds BETWEEN 1 AND 3600),
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (ended_at >= started_at)
);

CREATE TABLE IF NOT EXISTS assessment_attempts (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL CHECK (course_id IN ('immersion', 'career')),
  lesson_id TEXT NOT NULL,
  question_count INTEGER NOT NULL CHECK (question_count > 0),
  correct_count INTEGER NOT NULL CHECK (correct_count >= 0 AND correct_count <= question_count),
  score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assessment_answers (
  attempt_id BIGINT NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  selected_option_id TEXT NOT NULL,
  correct BOOLEAN NOT NULL,
  PRIMARY KEY (attempt_id, question_id)
);

CREATE TABLE IF NOT EXISTS speaking_attempts (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL CHECK (course_id IN ('immersion', 'career')),
  lesson_id TEXT NOT NULL,
  recognized_text TEXT NOT NULL,
  phrase_match_percent INTEGER NOT NULL CHECK (phrase_match_percent BETWEEN 0 AND 100),
  audio_stored BOOLEAN NOT NULL DEFAULT FALSE CHECK (audio_stored = FALSE),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS access_audit_log (
  id BIGSERIAL PRIMARY KEY,
  actor_user_id TEXT,
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('member_added', 'member_reactivated', 'member_deactivated')),
  target_email TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rate_limit_counters (
  scope TEXT NOT NULL,
  subject TEXT NOT NULL,
  window_started_at TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL CHECK (request_count > 0),
  expires_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (scope, subject)
);

CREATE INDEX IF NOT EXISTS course_access_members_active_idx ON course_access_members (active, role);
CREATE INDEX IF NOT EXISTS lesson_progress_user_course_idx ON lesson_progress (user_id, course_id, completed);
CREATE INDEX IF NOT EXISTS study_sessions_user_started_idx ON study_sessions (user_id, started_at DESC);
CREATE INDEX IF NOT EXISTS assessment_attempts_user_lesson_idx ON assessment_attempts (user_id, course_id, lesson_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS speaking_attempts_user_lesson_idx ON speaking_attempts (user_id, course_id, lesson_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS access_audit_log_created_idx ON access_audit_log (created_at DESC);
CREATE INDEX IF NOT EXISTS rate_limit_counters_expiry_idx ON rate_limit_counters (expires_at);

CREATE OR REPLACE FUNCTION enforce_active_member_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.active AND (TG_OP = 'INSERT' OR OLD.active = FALSE) THEN
    PERFORM pg_advisory_xact_lock(hashtext('english_forward_member_limit'));
    IF (SELECT COUNT(*) FROM course_access_members WHERE active = TRUE AND email <> NEW.email) >= 5 THEN
      RAISE EXCEPTION 'MEMBER_LIMIT_REACHED' USING ERRCODE = 'P0001';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS course_access_members_limit_trigger ON course_access_members;
CREATE TRIGGER course_access_members_limit_trigger
BEFORE INSERT OR UPDATE OF active ON course_access_members
FOR EACH ROW EXECUTE FUNCTION enforce_active_member_limit();

-- Preserva o único estado antigo, caso a tabela legada exista.
DO $$
BEGIN
  IF to_regclass('public.course_progress') IS NOT NULL THEN
    INSERT INTO users (id)
    SELECT DISTINCT user_id FROM course_progress
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO course_enrollments (user_id, course_id, last_lesson_id)
    SELECT user_id, course_id, lesson_id FROM course_progress
    ON CONFLICT (user_id, course_id) DO UPDATE SET last_lesson_id = EXCLUDED.last_lesson_id;

    INSERT INTO lesson_progress (user_id, course_id, lesson_id, completed, position_seconds, completed_at)
    SELECT user_id, course_id, lesson_id, completed, position_seconds,
      CASE WHEN completed THEN updated_at ELSE NULL END
    FROM course_progress
    ON CONFLICT (user_id, course_id, lesson_id) DO NOTHING;
  END IF;
END;
$$;

COMMIT;
