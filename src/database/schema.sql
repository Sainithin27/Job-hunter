-- Career-Ops German: Supabase PostgreSQL Schema
-- Run this in the Supabase SQL editor to initialize all tables.

CREATE TABLE IF NOT EXISTS jobs (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_hash         TEXT UNIQUE NOT NULL,
  job_id_external  TEXT,
  title            TEXT NOT NULL,
  company          TEXT NOT NULL,
  description      TEXT,
  location         TEXT,
  hours_per_week   TEXT,
  salary_range     TEXT,
  remote_status    TEXT,
  work_type        TEXT,
  posted_date      DATE,
  job_url          TEXT,
  source_portal    TEXT NOT NULL,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_jobs_created ON jobs (created_at);
CREATE INDEX IF NOT EXISTS idx_jobs_company ON jobs (company);

CREATE TABLE IF NOT EXISTS job_analyses (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id                   UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  relevance_score          NUMERIC(3,1),
  learning_score           NUMERIC(3,1),
  reputation_score         NUMERIC(3,1),
  level_score              NUMERIC(3,1),
  final_score              NUMERIC(3,1) NOT NULL,
  probability_percent      INTEGER,
  skill_gaps               JSONB,
  why_match                TEXT,
  red_flags                JSONB,
  green_flags              JSONB,
  recommendation           TEXT,
  raw_response             JSONB,
  analyzed_at              TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analyses_job ON job_analyses (job_id);
CREATE INDEX IF NOT EXISTS idx_analyses_score ON job_analyses (final_score);

CREATE TABLE IF NOT EXISTS recommendations (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id        UUID NOT NULL REFERENCES jobs(id),
  analysis_id   UUID NOT NULL REFERENCES job_analyses(id),
  run_date      DATE NOT NULL,
  rank          INTEGER NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (run_date, job_id)
);

CREATE INDEX IF NOT EXISTS idx_recs_date ON recommendations (run_date);

CREATE TABLE IF NOT EXISTS cvs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id            UUID NOT NULL REFERENCES jobs(id),
  recommendation_id UUID REFERENCES recommendations(id),
  html_content      TEXT,
  pdf_path          TEXT,
  generated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cover_letters (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id            UUID NOT NULL REFERENCES jobs(id),
  recommendation_id UUID REFERENCES recommendations(id),
  text_content      TEXT,
  pdf_path          TEXT,
  generated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS email_logs (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_date                DATE NOT NULL,
  recipient               TEXT NOT NULL,
  subject                 TEXT,
  html_payload            TEXT,
  sendgrid_message_id     TEXT,
  status                  TEXT,
  jobs_found_count        INTEGER,
  jobs_recommended_count  INTEGER,
  sent_at                 TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_email_date ON email_logs (run_date);

CREATE TABLE IF NOT EXISTS user_actions (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id    UUID REFERENCES jobs(id),
  action    TEXT,
  acted_at  TIMESTAMPTZ DEFAULT NOW()
);
