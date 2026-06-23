-- 001_create_jobs.sql
-- Distributed Job Queue: jobs table

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE jobs (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  queue_name    varchar(128) NOT NULL,
  payload       jsonb NOT NULL DEFAULT '{}',
  status        varchar(32) NOT NULL DEFAULT 'pending',
  attempts      int NOT NULL DEFAULT 0,
  max_attempts  int NOT NULL DEFAULT 3,
  run_at        timestamptz NOT NULL DEFAULT now(),
  locked_until  timestamptz,
  worker_id     varchar(128),
  error_message text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- Polling: find the next job for a queue
CREATE INDEX idx_jobs_poll
  ON jobs (queue_name, status, run_at, id);

-- Lease recovery: find orphaned active jobs
CREATE INDEX idx_jobs_lease
  ON jobs (status, locked_until)
  WHERE status = 'active';

-- Status lookups by creation time
CREATE INDEX idx_jobs_status_created
  ON jobs (status, created_at DESC);
