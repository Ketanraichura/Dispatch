# Architecture — Database

## Tables

### `jobs`

The single table that stores every job and its entire lifecycle.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `uuid` | PRIMARY KEY, DEFAULT `gen_random_uuid()` | Public job identifier returned by the API. |
| `queue_name` | `varchar(128)` | NOT NULL | Logical queue / handler group. |
| `payload` | `jsonb` | NOT NULL, DEFAULT `'{}'` | Job arguments. |
| `status` | `varchar(32)` | NOT NULL, DEFAULT `'pending'` | `pending`, `active`, `completed`, `failed`, `delayed`. |
| `attempts` | `int` | NOT NULL, DEFAULT `0` | Number of times the job has been picked. |
| `max_attempts` | `int` | NOT NULL, DEFAULT `3` | Maximum pick attempts. |
| `run_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | Earliest pick time (delayed jobs). |
| `locked_until` | `timestamptz` | nullable | Lease expiry for active jobs. |
| `worker_id` | `varchar(128)` | nullable | Worker instance that currently holds the job. |
| `error_message` | `text` | nullable | Last failure reason. |
| `created_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | Insertion time. |
| `updated_at` | `timestamptz` | NOT NULL, DEFAULT `now()` | Last mutation time. |

## Indexes

```sql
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
```

## Relationships

- None. The schema is intentionally denormalized to a single table for the first version.

## Key Queries

### Enqueue
```sql
INSERT INTO jobs (queue_name, payload, max_attempts, run_at, status)
VALUES ($1, $2, $3, $4, $5)
RETURNING id, status, created_at;
```

### Pick next job
```sql
WITH next_job AS (
  SELECT id
  FROM jobs
  WHERE queue_name = $1
    AND status IN ('pending', 'delayed')
    AND run_at <= now()
    AND (locked_until IS NULL OR locked_until <= now())
  ORDER BY run_at ASC, id ASC
  FOR UPDATE SKIP LOCKED
  LIMIT 1
)
UPDATE jobs
SET status = 'active',
    locked_until = now() + interval '5 minutes',
    worker_id = $2,
    attempts = attempts + 1,
    updated_at = now()
FROM next_job
WHERE jobs.id = next_job.id
RETURNING jobs.*;
```

### Complete / fail
```sql
-- Success
UPDATE jobs
SET status = 'completed',
    locked_until = NULL,
    worker_id = NULL,
    error_message = NULL,
    updated_at = now()
WHERE id = $1;

-- Failure with retry
UPDATE jobs
SET status = 'pending',
    run_at = now() + interval '1 minute' * $2,
    locked_until = NULL,
    worker_id = NULL,
    error_message = $3,
    updated_at = now()
WHERE id = $1;

-- Failure exhausted
UPDATE jobs
SET status = 'failed',
    locked_until = NULL,
    worker_id = NULL,
    error_message = $2,
    updated_at = now()
WHERE id = $1;
```
