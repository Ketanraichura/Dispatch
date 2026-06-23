# Feature — Consume Jobs

## Goal
Workers pull jobs from PostgreSQL and execute the registered handler for each job.

## User Story
As a developer, I want worker processes to consume jobs so that queued tasks actually run.

## Requirements
- A worker process polls PostgreSQL for available jobs.
- Poll query uses `FOR UPDATE SKIP LOCKED` to guarantee only one worker picks a job.
- The worker updates the job to `active`, sets `locked_until` and `worker_id`, then runs the handler.
- On success, the job is marked `completed`.
- On handler error, the job is handled by the retry feature.
- Multiple workers can run safely against the same database.

## Edge Cases
- No available jobs: worker sleeps for a configurable interval and polls again.
- Handler throws synchronously or rejects: caught and delegated to retry logic.
- Worker crash while active: another worker can pick the job after `locked_until` expires.
- Two workers poll simultaneously: row lock prevents double execution.

## Dependencies
- `jobs` table exists.
- Enqueue feature is working.
- Retry feature exists for failure path.

## API / Data Needed
- Internal worker loop.
- PostgreSQL `SELECT ... FOR UPDATE SKIP LOCKED` and `UPDATE` queries.

## Affected Files
*(Fill as you build)*
- `src/worker.ts`
- `src/db.ts`
- `src/handlers.ts`

## Notes
- Keep handlers async. Await their result before updating status.
- Polling interval should be configurable via environment variable.
