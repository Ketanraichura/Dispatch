# Feature — Delayed Jobs

## Goal
Allow jobs to be scheduled for execution at a future time.

## User Story
As a developer, I want to enqueue a job that runs after a delay so that time-based tasks execute at the right moment.

## Requirements
- `POST /jobs` accepts `options.delayMs`.
- Jobs with a future `runAt` are inserted with status `delayed`.
- Workers only pick jobs where `run_at <= now()`.
- Once the delay passes, the job behaves like a normal pending job.

## Edge Cases
- `delayMs` of 0 creates a job with `status = pending` and immediate `runAt`.
- `delayMs` negative is rejected with `400`.
- A delayed job enqueued while workers are idle is picked shortly after `runAt` (within poll interval).
- A delayed job with an elapsed `runAt` created by a clock skew is picked immediately.

## Dependencies
- Enqueue Jobs feature.
- Consume Jobs feature.

## API / Data Needed
- `POST /jobs` accepts `options.delayMs`.
- `jobs` table uses `run_at` for scheduling.

## Affected Files
*(Fill as you build)*
- `src/api.ts`
- `src/worker.ts`
- `src/db.ts`

## Notes
- Do not create a separate scheduler process. Workers already poll by `run_at`.
- Date math should use the database clock (`now()`) to avoid host clock skew issues.
