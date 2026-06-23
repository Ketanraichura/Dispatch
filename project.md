# Distributed Job Queue

## What It Is
A distributed background job processing system that lets Node.js services enqueue tasks over HTTP and worker processes consume them from PostgreSQL with retries, delays, and status tracking.

## The Problem
Developers building Node.js backends need reliable asynchronous work — image processing, email sending, report generation — without coupling it to the request/response cycle. Existing solutions like BullMQ (Redis) or Celery (Python) require extra infrastructure or languages.

## The Solution
A TypeScript service with a small HTTP API for enqueueing jobs and long-running worker processes that poll PostgreSQL, execute registered handlers, and manage retries and delayed execution.

## Target User
Solo Node.js developers or small backend teams who want a minimal, self-hosted job queue that runs entirely on PostgreSQL and Docker.

## Core Features
1. Enqueue jobs via HTTP API
2. Worker consumption of jobs
3. Automatic retries with backoff
4. Delayed/scheduled jobs
5. Job status tracking

## Success Criteria
- [ ] A client can POST `/jobs` and receive a unique job ID.
- [ ] A worker picks up a pending job and executes its registered handler.
- [ ] A failing job is retried up to `maxAttempts` and then marked `failed`.
- [ ] A job enqueued with a delay is not processed until the delay passes.
- [ ] `GET /jobs/:id` returns the current status, attempt count, and last error.

## Non-Goals
- Redis-backed transport
- Web dashboard or admin UI
- Multi-language SDKs
- Clustered worker leader election
- Webhook/SNS notifications
- Authentication or authorization

## Tech Stack
- Frontend: N/A
- Backend: Node.js, TypeScript, Express
- Worker: Node.js process polling PostgreSQL
- Database: PostgreSQL 16 (job store and queue)
- Queue transport: PostgreSQL row locks (`FOR UPDATE SKIP LOCKED`)
- Auth: None (trusted internal network)
- DevOps: Docker, Docker Compose

## Timeline
- Sprint 1 (Day 1-2): Docker dev environment, database schema, enqueue API, basic worker loop
- Sprint 2 (Day 3-4): Retries, delayed jobs, status API, error logging
- Sprint 3 (Day 5-6): Integration tests, observability, documentation
- Buffer (Day 7): Demo, portfolio write-up, buffer fixes

## Portfolio Summary
*(Fill after project — for interviews and resume)*

**Problem:**

**Architecture:**

**Hardest Challenge:**

**What I'd Do Differently:**

**Resume Bullet:**

**Interview Questions This Prepares:**
- How would you implement a job queue on top of PostgreSQL?
- How do you prevent two workers from picking up the same job?
- What happens if a worker crashes while processing a job?
