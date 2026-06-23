# Release Notes — v1.0.0

**Date:** 2026-06-24

First stable release of the Distributed Job Queue.

## What's Included

### Core
- PostgreSQL-backed job queue with `FOR UPDATE SKIP LOCKED` for safe concurrent work-stealing
- HTTP API: POST /jobs, GET /jobs/:id, GET /stats, GET /health
- Scalable worker pool with dynamic `hostname-pid` identity
- Handler registry with per-queue dispatch
- Configurable retry with fixed backoff (RETRY_DELAY_MS)
- Delayed job execution via claim-time pickup
- Lease-based crash recovery (5-minute lease, 60s heartbeat)
- Retention cleanup for completed/failed jobs (24h default)

### Database
- Jobs table with UUID primary key, JSONB payload, 5 status states
- 4 indexes: poll, claim, lease recovery, status lookup
- CHECK constraints: status enum, non-negative attempts, positive max_attempts
- 3 migrations (schema, constraints, claim index)

### Infrastructure
- Docker Compose: PostgreSQL 16, API (:3001), worker (scalable)
- Health checks and automatic service dependency ordering
- Environment variable configuration for all tunable parameters

### Testing
- 7 stress tests passing (100-job throughput, retry success, maxAttempts=1, delayed jobs, worker restart, lease recovery)
- 0 duplicate processing across 200+ test jobs
- 88-142 jobs/sec throughput measured

### Documentation
- Architecture docs with Mermaid diagrams (system, job lifecycle, worker lifecycle, heartbeat, retry)
- Interview guide (20 Q&A)
- Production improvement roadmap
- Resume bullets (3-bullet, 5-bullet, detailed)

## Known Limitations

- Fixed retry delay (no exponential backoff)
- No dead-letter queue for failed jobs
- No auth or HTTPS
- No structured logging (console.log)
- No Prometheus metrics
- Polling-based (no LISTEN/NOTIFY)
- No per-queue concurrency limits
- No job priority

## Breaking Changes

None — this is the first release.

## Upgrade Path

N/A
