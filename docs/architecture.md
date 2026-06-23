# Architecture

System design, database schema, and lifecycle diagrams for the Distributed Job Queue.

## System Architecture

```
┌──────────┐  POST /jobs  ┌──────────┐  INSERT  ┌────────────┐
│  Client  │ ──────────── │   API    │ ──────── │ PostgreSQL │
│          │              │ Express  │          │  jobs tbl  │
│          │ ◄─────────── │   :3001  │          │            │
│          │  GET /stats  └──────────┘          └─────┬──────┘
└──────────┘                                          │
                                                      │
                     poll: FOR UPDATE SKIP LOCKED     │
              ┌───────────────────────────────────────┤
              │                                       │
        ┌─────┴──────┐    ┌─────────────┐    ┌───────┴────┐
        │  Worker 1  │    │  Worker N   │    │  Worker 2  │
        │ hostname-pid│   │ hostname-pid│   │ hostname-pid│
        └─────┬──────┘    └──────┬──────┘    └──────┬─────┘
              │                   │                   │
              ▼                   ▼                   ▼
        ┌──────────┐        ┌──────────┐        ┌──────────┐
        │ Handler  │        │ Handler  │        │ Handler  │
        │ Registry │        │ Registry │        │ Registry │
        └──────────┘        └──────────┘        └──────────┘
```

**Components:**
- **API (Express)** — HTTP interface for enqueueing and inspecting jobs
- **PostgreSQL** — Single source of truth: job data, queue transport, row-level locking
- **Workers** — Standalone Node.js processes that poll, claim, and execute jobs
- **Handlers** — Registered async functions keyed by queue name

## Database Schema

### Jobs Table

```sql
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
```

### Column Responsibilities

| Column | Purpose |
|--------|---------|
| `id` | UUID primary key, returned by API |
| `queue_name` | Logical queue / handler group |
| `payload` | JSON job arguments |
| `status` | Lifecycle state (`pending`/`active`/`completed`/`failed`/`delayed`) |
| `attempts` | Times the job has been claimed |
| `max_attempts` | Maximum allowed claims before `failed` |
| `run_at` | Earliest pickup time (controls delayed execution) |
| `locked_until` | Lease expiry for active jobs |
| `worker_id` | Worker currently holding the job |
| `error_message` | Last failure reason (cleared on success) |
| `created_at` | Insertion timestamp |
| `updated_at` | Last mutation timestamp |

### Indexes

```sql
-- Polling: find next job for a specific queue
CREATE INDEX idx_jobs_poll ON jobs (queue_name, status, run_at, id);

-- Claim: cross-queue claim query (no queue_name filter)
CREATE INDEX idx_jobs_claim ON jobs (status, run_at, id);

-- Lease recovery: find orphaned active jobs
CREATE INDEX idx_jobs_lease ON jobs (status, locked_until) WHERE status = 'active';

-- Status lookups by creation time
CREATE INDEX idx_jobs_status_created ON jobs (status, created_at DESC);
```

### CHECK Constraints

```sql
ALTER TABLE jobs ADD CONSTRAINT chk_jobs_status
  CHECK (status IN ('pending', 'active', 'completed', 'failed', 'delayed'));

ALTER TABLE jobs ADD CONSTRAINT chk_jobs_attempts_positive
  CHECK (attempts >= 0);

ALTER TABLE jobs ADD CONSTRAINT chk_jobs_max_attempts_positive
  CHECK (max_attempts >= 1);
```

## Job Lifecycle

```mermaid
stateDiagram-v2
    [*] --> pending : enqueue (no delay)
    [*] --> delayed : enqueue (with delayMs)
    delayed --> active : run_at <= now, worker claims
    pending --> active : worker claims
    active --> completed : handler succeeds
    active --> pending : handler fails, attempts < max
    active --> failed : handler fails, attempts >= max
    active --> active : lease expires, reclaims (attempts++)
    completed --> [*]
    failed --> [*]
```

### Status Definitions

| Status | Meaning |
|--------|---------|
| `pending` | Ready for pickup |
| `delayed` | Scheduled for future (`run_at` in the future) |
| `active` | Being processed (has `locked_until` + `worker_id`) |
| `completed` | Done. Terminal. |
| `failed` | Exhausted retries. Terminal. |

### Invariants

1. `active` jobs always have `locked_until` and `worker_id` set
2. Non-active jobs always have `locked_until = NULL` and `worker_id = NULL`
3. `attempts` increments on every claim (including reclaims after lease expiry)
4. `error_message` set on failure, cleared on completion

## Worker Lifecycle

```mermaid
flowchart TD
    A[Worker Start] --> B[Generate WORKER_ID]
    B --> C[Start cleanup interval]
    C --> D[Main Loop]
    D --> E{Claim Job}
    E -->|No job| F[Sleep POLL_INTERVAL_MS]
    F --> D
    E -->|Job claimed| G[BEGIN transaction]
    G --> H[SELECT FOR UPDATE SKIP LOCKED]
    H --> I[UPDATE status=active]
    I --> J[COMMIT]
    J --> K[Start heartbeat interval]
    K --> L[Execute handler]
    L -->|Success| M[completeJob: status=completed]
    L -->|Failure| N[failJob: status=pending or failed]
    M --> O[Stop heartbeat]
    N --> O
    O --> D

    P[SIGTERM] --> Q[running = false]
    Q --> R[Finish current job]
    R --> S[Clear intervals]
    S --> T[Worker exits]
```

### Heartbeat Flow

```mermaid
sequenceDiagram
    participant W as Worker
    participant DB as PostgreSQL

    W->>DB: claimJob(workerId)
    DB-->>W: job (locked_until = now + 5min)

    loop Every 60s while processing
        W->>DB: heartbeatJob(jobId, workerId)
        DB-->>W: UPDATE locked_until = now + 5min
    end

    W->>W: Execute handler

    alt Success
        W->>DB: completeJob(jobId)
    else Failure
        W->>DB: failJob(jobId, attempts, maxAttempts, error)
    end
```

### Lease Recovery Flow

```mermaid
sequenceDiagram
    participant W1 as Worker 1
    participant DB as PostgreSQL
    participant W2 as Worker 2

    W1->>DB: claimJob()
    DB-->>W1: job (locked_until = now + 5min)
    W1->>W1: Processing...
    W1->>X: *crash*

    Note over DB: 5 minutes pass, lease expires

    W2->>DB: claimJob()
    Note over DB: claim query finds<br/>status='active' AND locked_until <= now()
    DB-->>W2: same job (attempts++)
    W2->>W2: Execute handler
    W2->>DB: completeJob()
```

### Retry Lifecycle

```mermaid
flowchart TD
    A[Handler fails] --> B{attempts < maxAttempts?}
    B -->|Yes| C[status=pending, run_at=now+5s]
    C --> D[Worker picks up again]
    D --> A
    B -->|No| E[status=failed, error_message set]
    E --> F[Terminal state]
```

## Key Queries

### Claim (Single query handles pending, delayed, and zombie recovery)

```sql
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
```

### Complete

```sql
UPDATE jobs
SET status = 'completed', locked_until = NULL, worker_id = NULL,
    error_message = NULL, updated_at = now()
WHERE id = $1 AND status = 'active';
```

### Fail (with retry)

```sql
UPDATE jobs
SET status = 'pending', run_at = now() + interval '1 millisecond' * $2,
    locked_until = NULL, worker_id = NULL, error_message = $3, updated_at = now()
WHERE id = $1 AND status = 'active';
```

### Heartbeat

```sql
UPDATE jobs
SET locked_until = now() + interval '5 minutes', updated_at = now()
WHERE id = $1 AND status = 'active' AND worker_id = $2;
```

### Retention Cleanup

```sql
DELETE FROM jobs
WHERE status IN ('completed', 'failed')
AND updated_at < now() - interval '1 hour' * $1;
```

## Design Decisions

| Decision | Rationale |
|----------|-----------|
| PostgreSQL as queue | Single dependency, `FOR UPDATE SKIP LOCKED` gives safe work-stealing |
| Polling over LISTEN/NOTIFY | Simpler, standard pattern, poll interval is 98% of latency anyway |
| Claim-time reclamation | No separate reaper — expired zombies picked up on next poll cycle |
| Fixed 5s retry delay | Fast for dev; same architecture as exponential, just different timing |
| Dynamic worker ID | `hostname-pid` distinguishes scaled workers without external coordination |
| CHECK constraints | Defense in depth: application validates input, database prevents corruption |
| Explicit BEGIN/COMMIT | `FOR UPDATE SKIP LOCKED` requires transaction semantics for correct locking |
