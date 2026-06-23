# Production Improvements

What to build next, why each was excluded from v1, and implementation notes.

---

## Exponential Backoff with Jitter

**What:** Replace fixed 5s retry delay with `delay = min(base * 2^attempt + random(0, jitter), maxDelay)`.

**Why excluded from v1:** Fixed delay is simpler to debug and sufficient for development. The retry mechanism (claim → fail → reschedule → re-claim) is the hard part — the timing formula is trivial to add later.

**Implementation:** Change the `run_at` calculation in `failJob()` in `src/db.ts`. No schema changes needed.

**Effort:** 1 hour

---

## Dead-Letter Queue

**What:** Move permanently failed jobs to a separate table for manual inspection instead of deleting them.

**Why excluded from v1:** Failed jobs are visible via `GET /jobs/:id` and `GET /stats`. Manual inspection is sufficient at small scale.

**Implementation:** New `dead_letter_jobs` table, move failed jobs instead of keeping them in `jobs`. Add `GET /dead-letter` endpoint.

**Effort:** 2 hours

---

## Structured Logging (pino)

**What:** Replace `console.log` with pino for structured JSON logging with log levels, request IDs, and correlation.

**Why excluded from v1:** `console.log` is sufficient for development. Structured logging is critical for production debugging but adds a dependency and changes every log line.

**Implementation:** Add pino dependency, create logger instance, replace all `console.log`/`console.error` calls. Add request ID middleware.

**Effort:** 1 hour

---

## Prometheus Metrics

**What:** Expose `/metrics` endpoint with job counts, processing latency, worker count, error rates.

**Why excluded from v1:** `GET /stats` covers basic observability. Prometheus adds a dependency and requires metrics instrumentation in every code path.

**Implementation:** Add `prom-client` dependency, instrument claim/complete/fail/heartbeat paths, expose `/metrics`.

**Effort:** 2 hours

---

## Priority Queues

**What:** Allow jobs to have priority levels (high/normal/low). Workers pick highest-priority jobs first.

**Why excluded from v1:** Adds complexity to the claim query (ORDER BY priority, run_at). All jobs are equal priority in v1.

**Implementation:** Add `priority` column to `jobs` table. Modify claim query to ORDER BY priority DESC, run_at ASC. New migration needed.

**Effort:** 2 hours

---

## Per-Queue Concurrency Limits

**What:** Limit how many workers can process a specific queue simultaneously. E.g., max 3 workers for `emails` queue.

**Why excluded from v1:** All queues share the same worker pool. Adding per-queue limits requires coordination between workers (distributed semaphore).

**Implementation:** Redis-based semaphore or database advisory locks. Workers check limit before claiming.

**Effort:** 3 hours

---

## LISTEN/NOTIFY for Instant Pickup

**What:** Use PostgreSQL's LISTEN/NOTIFY to wake workers immediately when a job is enqueued, instead of polling.

**Why excluded from v1:** Polling with 1s interval is simpler and sufficient. LISTEN/NOTIFY adds complexity (connection management, reconnection logic) for marginal latency improvement at low scale.

**Implementation:** API sends `NOTIFY jobs_pending` after enqueue. Worker listens on a dedicated connection. Falls back to polling if notification is missed.

**Effort:** 3 hours

---

## Queue Partitioning

**What:** Shard jobs across multiple tables or databases to reduce contention at high throughput.

**Why excluded from v1:** Single-table design is simple and correct. Partitioning adds routing logic, migration complexity, and cross-partition queries.

**Implementation:** Hash-based partitioning on `queue_name`. Each partition is a separate table with identical schema. Worker claims from all partitions.

**Effort:** 1-2 days

---

## Job Timeouts

**What:** Kill handlers that run longer than a configured timeout (e.g., 10 minutes).

**Why excluded from v1:** The heartbeat system prevents false reclaims for long-running jobs. Adding timeouts requires handler cancellation (AbortController) and careful cleanup.

**Implementation:** Pass `AbortController` signal to handlers. Worker sets timeout, calls `abort()` on expiry. Handler must check `signal.aborted`.

**Effort:** 2 hours

---

## Graceful Shutdown with Job Drain

**What:** On SIGTERM, stop accepting new jobs, finish all active jobs, then exit.

**Why excluded from v1:** Current behavior finishes the current job and exits. Full drain requires coordination between workers and a "draining" state.

**Implementation:** Add `draining` flag. On SIGTERM, set flag, wait for active jobs to complete, clear intervals, exit. New endpoint `GET /health` returns draining status.

**Effort:** 2 hours

---

## Web Dashboard

**What:** Admin UI showing queue depth, job status, worker health, recent failures.

**Why excluded from v1:** CLI/HTTP sufficient for development. Dashboard adds frontend code, auth, and a significant scope increase.

**Implementation:** React or Next.js app. Polls `GET /stats` and `GET /jobs`. WebSocket for real-time updates.

**Effort:** 1-2 days
