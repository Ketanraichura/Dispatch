# Interview Guide

20 likely interview questions about this project, with strong answers.

---

## 1. Why build a job queue on PostgreSQL instead of using Redis/BullMQ?

**Answer:** Two reasons. First, the constraint — PostgreSQL was the requirement, and I wanted to prove it's possible. Second, operational simplicity. If your app already uses Postgres, adding Redis means another service to monitor, secure, and backup. `FOR UPDATE SKIP LOCKED` gives you the same safe work-stealing that purpose-built brokers provide. The trade-off is higher latency (polling vs push) and lower throughput at scale, which is acceptable for many use cases.

---

## 2. How does `FOR UPDATE SKIP LOCKED` prevent duplicate processing?

**Answer:** When a worker selects a row with `FOR UPDATE`, PostgreSQL acquires an exclusive row lock. Other workers attempting to lock the same row either block (regular `FOR UPDATE`) or skip it entirely (`SKIP LOCKED`). The winning worker updates the row to `active` within the same transaction. The lock is released on `COMMIT`. Result: exactly one worker claims each job, with zero coordination overhead.

---

## 3. What happens when a worker crashes while processing a job?

**Answer:** The job is stuck in `active` status with an expired `locked_until` timestamp. On the next poll cycle, the claim query includes `status = 'active' AND locked_until <= now()` — it finds the orphaned job and reclaims it. The attempt counter increments, so the job doesn't retry infinitely. The lease is 5 minutes; recovery happens within one poll interval (1 second) after expiry.

---

## 4. Why use a fixed retry delay instead of exponential backoff?

**Answer:** For a v1, fixed delay is simpler to reason about and debug. The 5-second delay is configurable via `RETRY_DELAY_MS`. The architecture supports exponential backoff — you'd just change the `run_at` calculation in `failJob()`. I chose to ship the simple version first because the retry mechanism itself (claim → fail → reschedule → re-claim) is the hard part, not the timing formula.

---

## 5. How does the heartbeat system work?

**Answer:** When a worker claims a job, it sets `locked_until = now() + 5 minutes`. A `setInterval` fires every 60 seconds and runs `heartbeatJob()`, which extends `locked_until` by another 5 minutes. If the worker crashes, the heartbeat stops, the lease expires, and another worker reclaims the job. The heartbeat interval is configurable via `HEARTBEAT_INTERVAL_MS`.

---

## 6. What's the purpose of the explicit transaction on `claimJob()`?

**Answer:** `FOR UPDATE SKIP LOCKED` only works correctly within a transaction. Without an explicit `BEGIN`/`COMMIT`, the `pg` driver's default autocommit behavior could release the row lock before the `UPDATE` executes, allowing a second worker to claim the same job. The explicit transaction holds the lock through both the `SELECT` and the `UPDATE`.

---

## 7. Why did you add `idx_jobs_claim` when `idx_jobs_poll` already exists?

**Answer:** The claim query has no `queue_name` filter — it scans all queues. `idx_jobs_poll` starts with `queue_name` as the leading column, which is wasted for cross-queue claims. `idx_jobs_claim` on `(status, run_at, id)` matches the claim query's actual filter, making it efficient regardless of how many queues exist.

---

## 8. How does delayed job execution work without a separate scheduler?

**Answer:** The claim query handles it: `OR (status = 'delayed' AND run_at <= now())`. Workers already poll every second. Once a delayed job's `run_at` passes, it becomes claimable on the next poll cycle. No separate scheduler process needed — the existing poll loop naturally picks up delayed jobs when they're ready.

---

## 9. What are the scaling limitations of this design?

**Answer:** Three bottlenecks at high load: (1) Poll contention — many workers competing for row locks causes lock waits. (2) Table scan cost — with millions of completed jobs, the poll query gets slower. (3) Single-writer bottleneck — PostgreSQL handles one write at a time per row. Measured: 88-142 jobs/sec at 100 jobs. Projected: 50-100 jobs/sec at 10K jobs. Beyond that, you'd want LISTEN/NOTIFY, queue partitioning, or a purpose-built broker.

---

## 10. Why use CHECK constraints on the database when the application already validates?

**Answer:** Defense in depth. Application validation catches bad input from users. Database constraints catch bad code from developers — a bug in the worker that sets `status = 'banana'` or `attempts = -1` would corrupt data silently without constraints. The cost is negligible; the protection is real.

---

## 11. How would you add exponential backoff with jitter?

**Answer:** Change `failJob()` to calculate `run_at` based on attempt number: `delay = min(baseDelay * 2^attempts + random(0, jitter), maxDelay)`. The existing architecture supports this — the only change is the `run_at` calculation in `FAIL_RETRY_SQL`. No schema changes needed.

---

## 12. What's the role of the `locked_until` column?

**Answer:** It's a lease timestamp. When a worker claims a job, `locked_until` is set to `now() + 5 minutes`. Other workers can't claim the job while the lease is valid. If the processing worker crashes, the lease expires and the job becomes claimable again. It's the crash recovery mechanism — no heartbeats needed for short jobs.

---

## 13. How does the cleanup system prevent table bloat?

**Answer:** A `setInterval` in the worker runs `cleanupOldJobs()` every 5 minutes (configurable via `CLEANUP_INTERVAL_MS`). It deletes completed/failed jobs older than 24 hours (configurable via `JOB_RETENTION_HOURS`). Without this, the poll query scans increasingly many stale rows, degrading performance linearly with table size.

---

## 14. What happens if two workers poll at exactly the same time?

**Answer:** PostgreSQL's row-level locking handles this. Both workers enter the `SELECT ... FOR UPDATE SKIP LOCKED` query. One acquires the lock and gets the row; the other skips it and tries the next row. The transaction boundary ensures the lock is held through the `UPDATE`. Zero duplicates, zero coordination.

---

## 15. Why dynamic worker IDs (`hostname-pid`) instead of fixed names?

**Answer:** When you scale to 5 workers via `docker compose up --scale worker=5`, each needs a unique identity for debugging and audit trails. `hostname-pid` is generated automatically, human-readable, and distinguishable. Fixed names require external coordination (env vars, service discovery) that adds complexity for no benefit.

---

## 16. What would you change for production deployment?

**Answer:** Five things: (1) Structured logging (pino) instead of console.log. (2) Exponential backoff with jitter. (3) Dead-letter queue for manual inspection of failed jobs. (4) Prometheus metrics endpoint. (5) LISTEN/NOTIFY for instant job pickup instead of polling. None of these change the core architecture — they're incremental improvements on the same foundation.

---

## 17. How do you handle idempotency for retried jobs?

**Answer:** The contract is that handlers must be idempotent. Retries mean a handler may execute multiple times for the same job. The project documents this in the feature specs. For production, you'd add idempotency keys in the payload or a deduplication layer in the handler.

---

## 18. Why did you choose Express over Fastify?

**Answer:** Familiarity and ecosystem size. Express is the most widely used Node.js framework — any developer can read and maintain it. Fastify is faster, but the API is not the bottleneck (enqueue takes ~10ms). The queue mechanics are the hard part, not the framework.

---

## 19. How does the claim query handle three different job states in one SQL statement?

**Answer:** The `WHERE` clause has three `OR` conditions: `status = 'pending'` (normal pickup), `status = 'delayed' AND run_at <= now()` (delayed jobs past their schedule), and `status = 'active' AND locked_until <= now()` (zombie recovery). The `AND run_at <= now()` at the end is a redundant safety check. This design means one poll loop does everything — no separate processes for pending, delayed, or zombie jobs.

---

## 20. What's the hardest part of this project?

**Answer:** Getting `FOR UPDATE SKIP LOCKED` right. It requires explicit transactions, correct index design, and understanding PostgreSQL's locking semantics. The claim query went through three iterations: initial version without zombies, added zombie recovery, then realized the existing index was wrong for cross-queue claims and added `idx_jobs_claim`. Each change was driven by a real bug or performance issue, not speculation. The second hardest part was the heartbeat system — balancing lease duration (5 min) against heartbeat frequency (60s) to protect long-running jobs without overwhelming the database.
