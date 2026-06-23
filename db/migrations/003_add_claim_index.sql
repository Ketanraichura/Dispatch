-- 003_add_claim_index.sql
-- Add index optimized for the claim query (no queue_name filter)

CREATE INDEX idx_jobs_claim
  ON jobs (status, run_at, id);
