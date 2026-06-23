# decisions.md — Distributed Job Queue

> Every significant technical or product decision goes here.
> Format: Decision → Why → What was rejected → Date
> This file becomes interview prep gold.

---

## Decision: Use Node.js + TypeScript + Express + `pg`
**Chose:** Node.js with TypeScript, Express for the HTTP API, and the native `pg` driver for PostgreSQL.
**Why:** It is a familiar stack, keeps dependencies minimal, and the project goal is to demonstrate queue mechanics, not framework wizardry.
**Rejected:** Fastify (faster but less familiar to many), NestJS (too much boilerplate for a 7-day project), Prisma/TypeORM (ORM magic hides the SQL that matters here).
**Trade-off accepted:** Express is less performant than Fastify; manual SQL requires more care with migrations.
**Date:** 2026-06-24
**Interview angle:** "I chose Express and raw SQL because the hardest part of this project is the queue mechanics, not the framework. Keeping the stack boring let me focus on row locks, retries, and durability."

---

## Decision: PostgreSQL as both persistence and queue transport
**Chose:** Store jobs in PostgreSQL and have workers poll that table for new work.
**Why:** It satisfies the explicit PostgreSQL requirement and eliminates the need for Redis/RabbitMQ, reducing operational surface area.
**Rejected:** Redis-backed BullMQ, RabbitMQ, SQS.
**Trade-off accepted:** Higher base latency and polling load versus a purpose-built message broker.
**Date:** 2026-06-24
**Interview angle:** "I wanted to prove a queue can be built on a single durable store. PostgreSQL `FOR UPDATE SKIP LOCKED` gives safe work-stealing without adding another service."

---

## Decision: Polling worker with `FOR UPDATE SKIP LOCKED`
**Chose:** Workers repeatedly query for the oldest available job, lock it with `FOR UPDATE SKIP LOCKED`, then update status to `active`.
**Why:** It is the standard concurrency-safe pattern for Postgres queues and is simple to implement and reason about.
**Rejected:** `LISTEN/NOTIFY` push, PL/pgSQL dequeue function, third-party job libraries.
**Trade-off accepted:** Workers poll rather than reacting instantly; adds slight latency and CPU/database load.
**Date:** 2026-06-24
**Interview angle:** "Row locks guarantee only one worker gets a job. SKIP LOCKED prevents workers from blocking each other. It's the minimal primitive that solves the concurrency problem."

---

## Decision: Job statuses are `pending`, `active`, `completed`, `failed`, `delayed`
**Chose:** A small enum of statuses and a single `jobs` table for tracking.
**Why:** Keeps the data model small and gives users enough visibility without building an event log.
**Rejected:** Separate `job_events` table, fine-grained states like `retrying`/`scheduled`.
**Trade-off accepted:** Less observability into every transition; retry state is implicit from `attempts`, `max_attempts`, and `run_at`.
**Date:** 2026-06-24
**Interview angle:** "I started with five statuses because they cover the lifecycle. If I needed an audit trail later, I'd add an events table without changing the core schema."

---

## Decision: Fixed retry delay, no dead-letter queue
**Chose:** Retries use a configurable fixed backoff. After exhausting attempts the job is marked `failed`.
**Why:** Meets the requirement in the simplest way possible within 7 days.
**Rejected:** Exponential backoff with jitter, dead-letter queue, failure alert hooks.
**Trade-off accepted:** Less graceful for repeated transient failures; failed jobs stay in the main table.
**Date:** 2026-06-24
**Interview angle:** "I shipped fixed backoff to prove retries work. The next iteration would add exponential backoff and a dead-letter queue for manual review."

---

## Decision: 5-second retry delay for development
**Chose:** `RETRY_DELAY_MS=5000` (5 seconds) as the default retry delay.
**Why:** Faster verification during development and debugging. Same architecture as production.
**Rejected:** 1-minute delay (too slow for iteration), exponential backoff (overkill for Sprint 2).
**Trade-off accepted:** Jobs retry faster than they would in production; behavior is identical, only timing differs.
**Date:** 2026-06-24
**Interview angle:** "I started with 5-second retries for fast feedback loops. The env var makes it trivial to switch to 60 seconds or any other value for production."

---

## Decision: Delayed job execution via claim-time pickup
**Chose:** The claim query already handles delayed jobs: `OR (status = 'delayed' AND run_at <= now())`. No separate scheduler process.
**Why:** Zero additional infrastructure. The worker already polls; it naturally picks up delayed jobs once their run_at passes.
**Rejected:** Separate scheduler service, LISTEN/NOTIFY-based wake, cron-based pickup.
**Trade-off accepted:** Delayed jobs are picked within one poll interval (1s) rather than instantly.
**Date:** 2026-06-24
**Interview angle:** "The claim query handles delayed jobs, pending jobs, and zombie recovery in a single SQL statement. One poll loop does everything."

---

## Decision: Zombie job recovery via claim-time reclamation
**Chose:** Expand the claim query to pick up expired active jobs (status='active' AND locked_until <= now()) in addition to pending and ready delayed jobs.
**Why:** Worker crashes leave jobs stuck in 'active' status with expired leases. A reaper process adds complexity. Claim-time reclamation is zero-cost — the worker already polls, so it naturally picks up zombies on the next cycle.
**Rejected:** Separate reaper service, LISTEN/NOTIFY-based cleanup, heartbeat-based lease renewal.
**Trade-off accepted:** Zombies are recovered within one poll interval (1s) rather than instantly. Long-running jobs (>5 min lease) can still be double-executed.
**Date:** 2026-06-24
**Interview angle:** "I chose claim-time reclamation over a reaper because the worker already polls. Expired zombies get picked up on the next cycle with zero additional infrastructure."

---

## Decision: CHECK constraints on jobs table
**Chose:** Add CHECK constraints for status IN (valid values), attempts >= 0, max_attempts >= 1.
**Why:** Prevents invalid data at the database level. Application bugs cannot corrupt job states.
**Rejected:** Relying solely on application-level validation.
**Trade-off accepted:** Slight performance overhead from constraint checks (negligible).
**Date:** 2026-06-24
**Interview angle:** "I added CHECK constraints as a safety net. Application validation catches bad input; database constraints catch bad code. Defense in depth."

---

## Decision: Dynamic worker identity
**Chose:** Worker ID defaults to `${hostname}-${pid}` instead of a fixed env var.
**Why:** Scaled workers need distinguishable IDs for debugging and audit trails.
**Rejected:** Fixed WORKER_ID (all workers look identical), random UUID (not human-readable).
**Trade-off accepted:** Worker IDs are less predictable; must be set explicitly for reproducible tests.
**Date:** 2026-06-24
**Interview angle:** "I switched to hostname-pid so each worker is uniquely identifiable in logs and the database. It's the simplest way to distinguish scaled workers without external coordination."

---

## Decision: Heartbeat system for long-running jobs
**Chose:** Workers send periodic heartbeats (UPDATE locked_until) while processing a job. Lease extends by 5 minutes each heartbeat.
**Why:** Jobs longer than 5 minutes (the lease duration) would otherwise be reclaimed by other workers. Heartbeat keeps the lease alive.
**Rejected:** No heartbeat (jobs >5 min get double-executed), separate lease renewal process, longer base lease.
**Trade-off accepted:** Adds periodic DB writes during processing. Heartbeat interval is configurable (default 60s).
**Date:** 2026-06-24
**Interview angle:** "Heartbeats let long-running jobs coexist with lease-based crash recovery. The worker extends its lease every 60s; if it dies, the lease expires and another worker picks up the job."

---

## Decision: test-slow handler for verification
**Chose:** Register a `test-slow` handler that sleeps for `payload.ms` milliseconds (default 120s).
**Why:** Needed to verify heartbeat protection, crash recovery, and lease reclamation with real long-running jobs.
**Rejected:** Mocking timers, artificial delays in tests.
**Trade-off accepted:** Adds a test-only handler to production code (marked with ponytail comment).
**Date:** 2026-06-24
**Interview angle:** "I added a test-slow handler so I could verify real-world scenarios: worker crashes, lease expiry, heartbeat protection. The tests run against actual PostgreSQL and real processes."

---

## Decision: Explicit transaction wrapping on claimJob
**Chose:** Wrap `claimJob()` in `BEGIN` / `COMMIT` / `ROLLBACK` using a dedicated client connection from the pool.
**Why:** `FOR UPDATE SKIP LOCKED` requires transaction semantics to hold the row lock through the UPDATE. Relying on implicit transaction behavior in the `pg` driver is fragile and could lead to duplicate job claims under load.
**Rejected:** Relying on implicit transaction per statement, using `pool.query()` without explicit transaction.
**Trade-off accepted:** Uses a dedicated client connection per claim, slightly higher connection pressure.
**Date:** 2026-06-24
**Interview angle:** "FOR UPDATE SKIP LOCKED only works correctly within a transaction. I wrapped claimJob in an explicit BEGIN/COMMIT to guarantee the row lock is held through the UPDATE, preventing duplicate claims."

---

## Decision: idx_jobs_claim index for cross-queue claim queries
**Chose:** Add `CREATE INDEX idx_jobs_claim ON jobs (status, run_at, id)` as a separate migration.
**Why:** The claim query has no `queue_name` filter — it scans all queues. The existing `idx_jobs_poll` index starts with `queue_name`, which is wasted for cross-queue claims. The new index matches the claim query's effective filter.
**Rejected:** Removing existing indexes, rewriting claim query to accept queue_name.
**Trade-off accepted:** One additional index to maintain; slight write overhead on enqueue.
**Date:** 2026-06-24
**Interview angle:** "The claim query scans all queues, so the leading queue_name column in the poll index was wasted. I added a second index matching the actual claim pattern: (status, run_at, id)."

---

## Decision: Configurable job retention cleanup
**Chose:** Worker runs periodic cleanup via `cleanupOldJobs()`, deleting completed/failed jobs older than `JOB_RETENTION_HOURS` (default 24h). Cleanup interval is `CLEANUP_INTERVAL_MS` (default 5min).
**Why:** Completed and failed jobs accumulate forever, causing the poll query to scan millions of stale rows. At 100K+ jobs, this degrades worker performance linearly.
**Rejected:** Separate cleanup service, manual cleanup, no cleanup (unbounded growth).
**Trade-off accepted:** Adds periodic DELETE queries; cleanup runs in the worker process (not a dedicated service).
**Date:** 2026-06-24
**Interview angle:** "Without cleanup, the poll query degrades linearly with table size. I added configurable retention that runs in the worker, deleting old completed/failed jobs periodically."

---

## Decision: GET /stats endpoint
**Chose:** Simple `SELECT status, count(*) FROM jobs GROUP BY status` query. No caching.
**Why:** Lightweight observability for queue depth. Single SQL query, no additional infrastructure.
**Rejected:** Prometheus metrics, in-memory counters, separate stats service.
**Trade-off accepted:** Query runs on every request; negligible at low throughput.
**Date:** 2026-06-24
**Interview angle:** "I added a stats endpoint for basic observability. A single GROUP BY query gives instant visibility into queue health without adding caching or metrics infrastructure."

---

## Decision: test-flaky handler
**Chose:** Handler that fails first N attempts then succeeds, controlled by `payload.failUntil`.
**Why:** Needed to verify retry success after intermediate failures — a critical queue behavior that test-fail (always fails) and test-slow (always succeeds) cannot test.
**Rejected:** Mocking handler behavior, separate test files.
**Trade-off accepted:** Adds test-only handler to production code.
**Date:** 2026-06-24
**Interview angle:** "I added a flaky handler to test the retry-success path. It fails until a configurable attempt, then succeeds — proving the queue correctly handles transient failures."

---

## Decision: Stress test approach
**Chose:** Manual bash scripts with curl + psql against real Docker Compose services. No test framework.
**Why:** The queue's correctness depends on real PostgreSQL behavior (row locks, FOR UPDATE SKIP LOCKED). Mocking would miss concurrency bugs.
**Rejected:** Jest/Vitest with mocked DB, k6 for load testing.
**Trade-off accepted:** Tests are not automated in CI; manual execution required.
**Date:** 2026-06-24
**Interview angle:** "I ran all stress tests against real PostgreSQL in Docker. Mocking the database would miss the exact concurrency bugs I'm trying to prevent — row lock contention, lease races, duplicate claims."
