import pg from "pg";

const pool = new pg.Pool({
  connectionString:
    process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/jobqueue",
  max: 10,
});

export default pool;

// ---------- Query helpers ----------

export interface ClaimedJob {
  id: string;
  queue_name: string;
  payload: Record<string, unknown>;
  attempts: number;
  max_attempts: number;
}

const CLAIM_SQL = `
  WITH next_job AS (
    SELECT id
    FROM jobs
    WHERE (
      status = 'pending'
      OR (status = 'delayed' AND run_at <= now())
      OR (status = 'active' AND locked_until <= now())
    )
    AND run_at <= now()
    ORDER BY run_at ASC, id ASC
    FOR UPDATE SKIP LOCKED
    LIMIT 1
  )
  UPDATE jobs
  SET status = 'active',
      locked_until = now() + interval '5 minutes',
      worker_id = $1,
      attempts = attempts + 1,
      updated_at = now()
  FROM next_job
  WHERE jobs.id = next_job.id
  RETURNING jobs.*;
`;

export async function claimJob(workerId: string): Promise<ClaimedJob | null> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(CLAIM_SQL, [workerId]);
    await client.query("COMMIT");
    if (rows.length === 0) return null;
    const j = rows[0];
    return {
      id: j.id,
      queue_name: j.queue_name,
      payload: j.payload,
      attempts: j.attempts,
      max_attempts: j.max_attempts,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

const COMPLETE_SQL = `
  UPDATE jobs
  SET status = 'completed',
      locked_until = NULL,
      worker_id = NULL,
      error_message = NULL,
      updated_at = now()
  WHERE id = $1 AND status = 'active';
`;

export async function completeJob(id: string): Promise<void> {
  await pool.query(COMPLETE_SQL, [id]);
}

const RETRY_DELAY_MS = Number(process.env.RETRY_DELAY_MS) || 5000;

const FAIL_RETRY_SQL = `
  UPDATE jobs
  SET status = 'pending',
      run_at = now() + interval '1 millisecond' * $2,
      locked_until = NULL,
      worker_id = NULL,
      error_message = $3,
      updated_at = now()
  WHERE id = $1 AND status = 'active';
`;

const FAIL_FINAL_SQL = `
  UPDATE jobs
  SET status = 'failed',
      locked_until = NULL,
      worker_id = NULL,
      error_message = $2,
      updated_at = now()
  WHERE id = $1 AND status = 'active';
`;

export async function failJob(
  id: string,
  attempts: number,
  maxAttempts: number,
  errorMessage: string
): Promise<void> {
  if (attempts < maxAttempts) {
    await pool.query(FAIL_RETRY_SQL, [id, RETRY_DELAY_MS, errorMessage]);
  } else {
    await pool.query(FAIL_FINAL_SQL, [id, errorMessage]);
  }
}

// ---------- Heartbeat ----------

const HEARTBEAT_SQL = `
  UPDATE jobs
  SET locked_until = now() + interval '5 minutes',
      updated_at = now()
  WHERE id = $1 AND status = 'active' AND worker_id = $2;
`;

export async function heartbeatJob(id: string, workerId: string): Promise<void> {
  await pool.query(HEARTBEAT_SQL, [id, workerId]);
}

// ---------- Retention cleanup ----------

const RETENTION_HOURS = Number(process.env.JOB_RETENTION_HOURS) || 24;

const CLEANUP_SQL = `
  DELETE FROM jobs
  WHERE status IN ('completed', 'failed')
  AND updated_at < now() - interval '1 hour' * $1;
`;

export async function cleanupOldJobs(): Promise<number> {
  const { rowCount } = await pool.query(CLEANUP_SQL, [RETENTION_HOURS]);
  return rowCount ?? 0;
}
