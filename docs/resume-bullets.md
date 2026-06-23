# Resume Assets

Ready-to-use content for resumes, portfolios, and interview prep.

---

## 3-Bullet Version

- Built a distributed job queue in TypeScript using PostgreSQL's `FOR UPDATE SKIP LOCKED` for safe concurrent work-stealing, achieving 142 jobs/sec with 5 workers and zero duplicate processing
- Designed lease-based crash recovery with heartbeat extension, enabling automatic reclamation of orphaned jobs within 5 minutes of worker failure
- Shipped a production-ready system with Docker Compose, configurable retry/delay/cleanup, and comprehensive stress testing (7 test scenarios, 200+ jobs verified)

---

## 5-Bullet Version

- Architected a PostgreSQL-backed distributed job queue that eliminates Redis as a dependency, using `FOR UPDATE SKIP LOCKED` row-level locking for safe concurrent claim across multiple workers
- Implemented a single SQL claim query that handles pending jobs, delayed scheduling, and zombie recovery in one statement — no separate scheduler or reaper process needed
- Built lease-based crash recovery with configurable heartbeat extension (60s interval, 5-minute lease), proven to survive worker restarts and force-expired leases via automated stress tests
- Achieved 142 jobs/sec throughput with 5 workers, 88 jobs/sec with 2 workers, and zero duplicate processing across 200+ test jobs — documented in load-results.md with latency breakdown
- Designed for production: CHECK constraints for data integrity, defensive status checks preventing double-completion, configurable retention cleanup, and dynamic worker identity for debugging

---

## Detailed Project Description

**Distributed Job Queue** — A minimal, PostgreSQL-backed background job processing system for Node.js/TypeScript.

**Problem:** Developers building Node.js backends need reliable asynchronous work (image processing, email sending, report generation) without coupling it to the request/response cycle. Existing solutions like BullMQ require Redis; Celery requires Python. Both add operational complexity.

**Solution:** A TypeScript service with an HTTP API for enqueueing jobs and long-running worker processes that poll PostgreSQL, execute registered handlers, and manage retries and delayed execution. Uses `FOR UPDATE SKIP LOCKED` for safe concurrent work-stealing — the same primitive that powers purpose-built message brokers.

**Architecture:**
- **API layer:** Express server with POST /jobs (enqueue), GET /jobs/:id (status), GET /stats (queue depth), GET /health
- **Queue transport:** PostgreSQL `jobs` table with row-level locking. Single claim query handles pending, delayed, and zombie recovery.
- **Worker pool:** Scalable consumer processes with dynamic `hostname-pid` identity, heartbeat-based lease extension, and configurable poll interval
- **Retry system:** Configurable max attempts with fixed backoff. Failed jobs rescheduled with future `run_at`.
- **Crash recovery:** 5-minute lease with 60s heartbeat. Orphaned jobs auto-reclaimed on next poll cycle.

**Key Technical Decisions:**
- PostgreSQL over Redis: single dependency, satisfies constraint, `FOR UPDATE SKIP LOCKED` gives safe work-stealing
- Claim-time reclamation over separate reaper: zero additional infrastructure
- Explicit transactions on claim: `FOR UPDATE SKIP LOCKED` requires transaction semantics
- CHECK constraints: defense in depth against application bugs
- Dynamic worker IDs: distinguishable scaled workers without external coordination

**Results:**
- 142 jobs/sec with 5 workers, 88 jobs/sec with 2 workers
- Zero duplicate processing across 200+ test jobs
- 7 stress tests passing (100-job throughput, retry success, maxAttempts=1, delayed jobs, worker restart, lease recovery)
- 2 production dependencies (express, pg), 4 dev dependencies

**Tech:** TypeScript, Node.js 20, Express 4, PostgreSQL 16, Docker Compose, `pg` driver (raw SQL, no ORM)

---

## Interview Angles

| Topic | What to Emphasize |
|-------|-------------------|
| Queue design | Single claim query handles three states; no separate processes |
| Concurrency | `FOR UPDATE SKIP LOCKED` + explicit transactions |
| Crash recovery | Lease expiry + heartbeat extension = automatic reclamation |
| Index design | Why `idx_jobs_claim` was needed beyond `idx_jobs_poll` |
| Scaling limits | Poll contention, table bloat, projected throughput |
| Trade-offs | PostgreSQL vs Redis, polling vs LISTEN/NOTIFY, fixed vs exponential backoff |
| Code quality | CHECK constraints, defensive status checks, test coverage |
