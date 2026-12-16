-- Learning Hub, stage 3: course waitlist.
-- Safe to run more than once (every statement is idempotent).
-- Run it with `npm run db:migrate`, or paste it into the Neon SQL editor.

-- People who asked to be told when enrolment opens for a course.
-- Email is stored in lower case, so the same person cannot join the same course twice.
CREATE TABLE IF NOT EXISTS lh_waitlist (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id   uuid NOT NULL REFERENCES lh_courses(id) ON DELETE CASCADE,
  name        text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  email       text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 200 AND email = lower(email)),
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (course_id, email)
);

CREATE INDEX IF NOT EXISTS lh_waitlist_course_idx ON lh_waitlist (course_id, created_at);

INSERT INTO schema_migrations (name) VALUES ('002_learning_hub_waitlist') ON CONFLICT (name) DO NOTHING;
