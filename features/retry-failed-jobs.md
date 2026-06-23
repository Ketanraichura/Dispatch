# Feature — Retry Failed Jobs

## Goal
Automatically retry jobs that fail, up to a maximum number of attempts, with a configurable delay.

## User Story
As a developer, I want failed jobs to retry automatically so that transient errors do not require manual intervention.

## Requirements
- Each job has `attempts` and `max_attempts` fields.
- When a handler fails, the worker increments `attempts` and reschedules the job for a future `run_at`.
- The retry delay is fixed and configurable per queue or job.
- If `attempts` reaches `max_attempts`, the job is marked `failed` and not retried.
- The last error message is stored in `error_message`.

## Edge Cases
- `maxAttempts` of 1 means no retries after the first failure.
- Handler succeeds on retry: job becomes `completed`.
- Handler fails permanently: job becomes `failed` after max attempts.
- Job is picked after lease expiry: the retry still respects remaining attempts.

## Dependencies
- Consume Jobs feature is implemented.
- `jobs` table supports `attempts`, `max_attempts`, `run_at`, `error_message`.

## API / Data Needed
- Internal worker logic.
- Updates to `jobs` table.

## Affected Files
*(Fill as you build)*
- `src/worker.ts`
- `src/db.ts`

## Notes
- For this version, use fixed backoff. Exponential backoff is a future enhancement.
- Consider making handlers idempotent; retries mean a handler may run multiple times.
