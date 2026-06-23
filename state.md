# State — Distributed Job Queue

> This file is the single source of truth when context compacts.
> Agent reads this first. Always keep it current.

Last Updated: 2026-06-24
Current Sprint: 4 (complete)

---

## Completed
- Discovery skeleton generated
- Stack and architecture decided
- Project initialized (package.json, tsconfig.json, .gitignore)
- Jobs table migration created and applied
- Migration runner (db/migrate.ts)
- DB connection pool (src/db.ts)
- Validation module (src/validation.ts)
- API: GET /health, POST /jobs, GET /jobs/:id, GET /stats
- Docker: Dockerfile, docker-compose.yml
- PostgreSQL service with healthcheck
- API runs on port 3001 (3000 was occupied)
- Docker Compose up and verified
- Worker consume logic (FOR UPDATE SKIP LOCKED)
- Handler registry (src/handlers.ts)
- Query helpers: claimJob, completeJob, failJob, heartbeatJob, cleanupOldJobs (src/db.ts)
- Retry system with 5s fixed delay
- Multi-worker concurrency verified (2 workers, 10 jobs, 0 duplicates)
- Zombie job recovery via claim-time reclamation (claim query expanded)
- CHECK constraints on status, attempts, max_attempts
- Defensive status checks in completeJob/failJob (WHERE status='active')
- Dynamic worker identity (hostname-pid)
- Delayed job execution (claim query picks delayed jobs when run_at <= now())
- Heartbeat system (extends locked_until while processing, 5-minute lease)
- test-slow handler for long-running job testing
- Explicit transaction wrapping on claimJob (BEGIN/COMMIT/ROLLBACK)
- idx_jobs_claim index for cross-queue claim query
- Configurable job retention cleanup (JOB_RETENTION_HOURS, CLEANUP_INTERVAL_MS)
- **GET /stats endpoint (job counts by status)**
- **test-flaky handler for retry-success verification**
- **Stress tests: 100 jobs × 2 workers (88 jobs/sec), 100 jobs × 5 workers (142 jobs/sec)**
- **All 7 verification tests passing (zero duplicates)**
- **Architecture diagrams: job lifecycle, worker lifecycle**
- **Final audit complete**

## In Progress
- Nothing

## Blocked
- Nothing

## Next Up
- Sprint 5: Multiple queue support
- Sprint 6: Graceful shutdown improvements
- Sprint 7: Production hardening

## Known Issues
- Port 3000 occupied on host; API uses 3001

## Decisions Made This Sprint
- Heartbeat interval configurable via HEARTBEAT_INTERVAL_MS (default 60s)
- test-slow handler accepts payload.ms for configurable sleep duration
- Heartbeat fires as interval during processJob, cleared in finally block
- Lease duration 5 minutes (hardcoded in claim query)
- claimJob uses explicit transaction for FOR UPDATE SKIP LOCKED correctness
- idx_jobs_claim on (status, run_at, id) for cross-queue claim queries
- Retention cleanup: configurable via JOB_RETENTION_HOURS (default 24h), CLEANUP_INTERVAL_MS (default 5min)
- **GET /stats: simple GROUP BY query, no caching**
- **test-flaky: fails first N attempts then succeeds (payload.failUntil)**

## What The Agent Should Know Right Now
- All services running via `docker compose up -d`
- API at localhost:3001, Postgres at localhost:5432
- Worker polls every 1s, claims pending/delayed/expired-active jobs
- Retry delay is 5s (configurable via RETRY_DELAY_MS)
- Heartbeat extends lease every 60s (configurable via HEARTBEAT_INTERVAL_MS)
- Cleanup deletes completed/failed jobs older than 24h (configurable via JOB_RETENTION_HOURS)
- Verify: `curl http://localhost:3001/health`
- Stats: `curl http://localhost:3001/stats`
- Enqueue: `curl -X POST http://localhost:3001/jobs -H "Content-Type: application/json" -d '{"queue":"test","payload":{"key":"val"}}'`
- Enqueue delayed: `curl -X POST http://localhost:3001/jobs -H "Content-Type: application/json" -d '{"queue":"test","payload":{"key":"val"},"options":{"delayMs":10000}}'`
- Test handlers: `test-fail`, `test-slow` (payload.ms), `test-flaky` (payload.failUntil)
- CHECK constraints enforce valid status values and non-negative attempts
- Throughput: 88-142 jobs/sec (tested with 100 jobs, 2-5 workers)
