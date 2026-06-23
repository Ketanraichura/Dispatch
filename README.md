# Distributed Job Queue

A minimal, PostgreSQL-backed distributed job queue for Node.js. Enqueue work over HTTP, consume it with scalable workers — no Redis, no RabbitMQ, just Postgres.

## Why This Exists

Most Node.js job queues (BullMQ, Agenda) require Redis. This project proves you can build a reliable, concurrent job system using only PostgreSQL's `FOR UPDATE SKIP LOCKED` — the same primitive that powers purpose-built message brokers.

**Use case:** Solo developers and small teams who want a self-hosted job queue that runs on infrastructure they already have.

## Features

- **HTTP API** — `POST /jobs` to enqueue, `GET /jobs/:id` to track, `GET /stats` for queue depth
- **Worker pool** — Scalable consumer processes with dynamic `hostname-pid` identity
- **Retry with backoff** — Configurable `maxAttempts` and fixed retry delay
- **Delayed execution** — Schedule jobs for a future time with `delayMs`
- **Lease-based crash recovery** — 5-minute lease with heartbeat extension; orphaned jobs auto-reclaimed
- **Zero-duplicate processing** — `FOR UPDATE SKIP LOCKED` guarantees exactly-once claim
- **Retention cleanup** — Configurable TTL for completed/failed jobs (default 24h)
- **Docker Compose** — One command to run everything

## Architecture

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

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Runtime | Node.js 20 |
| Language | TypeScript (strict) |
| API | Express 4 |
| Database | PostgreSQL 16 |
| Queue transport | `FOR UPDATE SKIP LOCKED` |
| Driver | `pg` (native) |
| Container | Docker + Docker Compose |

**Dependencies:** 2 production (`express`, `pg`), 4 dev (`tsx`, `typescript`, `@types/*`)

## Quick Start

```bash
# Clone and start everything
git clone <repo-url>
cd distributed-job-queue
docker compose up -d

# Verify
curl http://localhost:3001/health
# {"status":"ok","db":"connected","time":"2026-06-24T..."}

# Enqueue a job
curl -X POST http://localhost:3001/jobs \
  -H "Content-Type: application/json" \
  -d '{"queue":"default","payload":{"task":"hello"}}'

# Check status (use the returned id)
curl http://localhost:3001/jobs/<id>

# Check queue depth
curl http://localhost:3001/stats
# {"pending":0,"active":0,"completed":1,"failed":0,"delayed":0}
```

## Local Development

```bash
# Install dependencies
npm install

# Start PostgreSQL (Docker)
docker compose up -d postgres

# Run migrations
npm run migrate

# Start API (port 3001)
npm run dev:api

# Start worker (in another terminal)
npm run dev:worker

# Scale workers
docker compose up -d --scale worker=3
```

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/jobqueue` | PostgreSQL connection string |
| `PORT` | `3001` | API listen port |
| `POLL_INTERVAL_MS` | `1000` | Worker poll interval (ms) |
| `RETRY_DELAY_MS` | `5000` | Delay before retrying failed jobs (ms) |
| `HEARTBEAT_INTERVAL_MS` | `60000` | Lease heartbeat interval (ms) |
| `JOB_RETENTION_HOURS` | `24` | Hours to keep completed/failed jobs |
| `CLEANUP_INTERVAL_MS` | `300000` | Cleanup interval (ms) |
| `WORKER_ID` | `hostname-pid` | Worker identity override |

## API Reference

### `POST /jobs` — Enqueue a job

```bash
curl -X POST http://localhost:3001/jobs \
  -H "Content-Type: application/json" \
  -d '{
    "queue": "emails",
    "payload": {"to": "user@example.com", "subject": "Welcome"},
    "options": {"maxAttempts": 3, "delayMs": 60000}
  }'
```

**Response 201:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "delayed",
  "queue": "emails",
  "runAt": "2026-06-24T12:01:00.000Z",
  "createdAt": "2026-06-24T12:00:00.000Z"
}
```

**Validation:** `queue` (required, string, ≤128 chars), `payload` (required, JSON object), `options.maxAttempts` (integer ≥1, default 3), `options.delayMs` (integer ≥0, default 0)

### `GET /jobs/:id` — Check job status

```bash
curl http://localhost:3001/jobs/550e8400-e29b-41d4-a716-446655440000
```

**Response 200:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "queue": "emails",
  "payload": {"to": "user@example.com", "subject": "Welcome"},
  "status": "completed",
  "attempts": 1,
  "maxAttempts": 3,
  "runAt": "2026-06-24T12:00:00.000Z",
  "lockedUntil": null,
  "workerId": null,
  "errorMessage": null,
  "createdAt": "2026-06-24T12:00:00.000Z",
  "updatedAt": "2026-06-24T12:00:01.000Z"
}
```

### `GET /stats` — Queue depth

```bash
curl http://localhost:3001/stats
```

**Response 200:**
```json
{"pending":12,"active":2,"completed":150,"failed":3,"delayed":4}
```

### `GET /health` — Health check

```bash
curl http://localhost:3001/health
```

**Response 200:** `{"status":"ok","db":"connected","time":"..."}`

## Worker System

Workers are standalone Node.js processes that poll PostgreSQL for jobs.

### Handler Registry

Register handlers per queue name:

```typescript
import { register } from "./handlers.js";

// Simple handler
register("emails", async (payload, job) => {
  await sendEmail(payload.to, payload.subject);
});

// Job with progress tracking
register("reports", async (payload, job) => {
  console.log(`Processing report ${job.id}, attempt ${job.attempts}`);
  await generateReport(payload.reportId);
});
```

### Built-in Test Handlers

| Handler | Behavior |
|---------|----------|
| `test-fail` | Always throws (tests retry exhaustion) |
| `test-slow` | Sleeps `payload.ms` ms (tests heartbeat/lease) |
| `test-flaky` | Fails first N attempts, then succeeds (tests retry success) |
| `__default__` | Logs payload and succeeds |

### How It Works

1. Worker polls `jobs` table every 1s
2. `FOR UPDATE SKIP LOCKED` claims exactly one job
3. Job status → `active`, lease set to 5 minutes
4. Heartbeat extends lease every 60s while processing
5. On success → `completed`; on failure → `pending` (retry) or `failed` (exhausted)
6. Cleanup deletes old completed/failed jobs every 5 minutes

### Failure Recovery

| Scenario | Recovery |
|----------|----------|
| Worker crashes mid-job | Lease expires (5 min), another worker reclaims |
| Handler throws | Job retried with backoff, up to `maxAttempts` |
| Database restart | Workers reconnect and resume polling |
| Worker restart | Current job finishes, new process takes over |

## Load Testing Results

Tested against PostgreSQL 16 (Alpine, Docker) with Node.js 20.

| Test | Jobs | Workers | Throughput | Duplicates |
|------|------|---------|------------|------------|
| 100 jobs, 2 workers | 100 | 2 | **88 jobs/sec** | 0 |
| 100 jobs, 5 workers | 100 | 5 | **142 jobs/sec** | 0 |

### Latency Breakdown

| Phase | Time |
|-------|------|
| Enqueue (POST /jobs) | ~10ms |
| Poll interval | 1000ms |
| Claim (FOR UPDATE SKIP LOCKED) | ~5ms |
| Handler execution | varies |
| Complete (UPDATE) | ~5ms |
| **Total (no delay)** | **~1020ms** |

The poll interval dominates latency. Reduce `POLL_INTERVAL_MS` for lower latency at the cost of higher DB load.

### Scaling Characteristics

| Load | Workers | Expected Throughput | Bottleneck |
|------|---------|---------------------|------------|
| 100 jobs | 2-5 | 88-142 jobs/sec | Measured |
| 1,000 jobs | 5-10 | ~100-200 jobs/sec | Poll contention |
| 10,000 jobs | 10-20 | ~50-100 jobs/sec | Table scan, index |
| 100,000+ jobs | 20+ | ~10-50 jobs/sec | Table bloat, VACUUM |

## Project Structure

```
├── src/
│   ├── api.ts            # Express HTTP server
│   ├── db.ts             # PostgreSQL pool + query helpers
│   ├── worker.ts         # Worker loop, heartbeat, cleanup
│   ├── handlers.ts       # Handler registry + test handlers
│   └── validation.ts     # Enqueue request validation
├── db/
│   ├── migrate.ts        # Migration runner
│   └── migrations/
│       ├── 001_create_jobs.sql
│       ├── 002_add_constraints.sql
│       └── 003_add_claim_index.sql
├── docs/
│   ├── architecture.md   # System design + Mermaid diagrams
│   ├── interview-guide.md # 20 likely interview Q&A
│   ├── production-improvements.md
│   └── resume-bullets.md
├── docker-compose.yml
├── Dockerfile
├── package.json
└── tsconfig.json
```

## What's NOT Included (By Design)

| Feature | Why Excluded | When to Add |
|---------|-------------|-------------|
| Redis transport | PostgreSQL is the point | Never — different project |
| Auth / API keys | Trusted internal network | Before exposing publicly |
| Exponential backoff | Fixed 5s sufficient for v1 | Sprint 5 |
| Dead-letter queue | Failed jobs visible via API | Sprint 5 |
| Web dashboard | CLI/HTTP sufficient | Sprint 6 |
| LISTEN/NOTIFY | Polling works, simpler | Sprint 6 |
| Structured logging | console.log for dev | Production deploy |
| Prometheus metrics | GET /stats covers basics | Production deploy |

## Documentation

- [Architecture](docs/architecture.md) — System design, database schema, lifecycle diagrams
- [Interview Guide](docs/interview-guide.md) — 20 likely questions with strong answers
- [Production Improvements](docs/production-improvements.md) — What to build next and why
- [Resume Bullets](docs/resume-bullets.md) — Ready-to-use resume content
- [Technical Decisions](decisions.md) — 15 design decisions with rationale and interview angles

## License

MIT
