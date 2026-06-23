-- 002_add_constraints.sql
-- Add CHECK constraints for data integrity

ALTER TABLE jobs
  ADD CONSTRAINT chk_jobs_status
  CHECK (status IN ('pending', 'active', 'completed', 'failed', 'delayed'));

ALTER TABLE jobs
  ADD CONSTRAINT chk_jobs_attempts_positive
  CHECK (attempts >= 0);

ALTER TABLE jobs
  ADD CONSTRAINT chk_jobs_max_attempts_positive
  CHECK (max_attempts >= 1);
