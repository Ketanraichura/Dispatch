# Verification — Delayed Jobs

> Agent cannot mark this feature complete until every box is checked.
> No exceptions.

## Functional Checks
- [x] `POST /jobs` with `delayMs: 60000` returns status `delayed` and future `runAt`.
- [x] The delayed job is not picked before `runAt`.
- [x] The delayed job is picked and completed after `runAt` passes.
- [x] `delayMs: 0` creates a job with status `pending` and `runAt` approximately equal to `createdAt`.

## Edge Case Checks
- [x] Negative `delayMs` returns `400`.
- [x] Very large `delayMs` (e.g., days) is accepted and scheduled correctly.
- [x] System restart does not lose the delayed schedule.
- [x] Multiple delayed jobs are processed in `runAt` order.

## Data Checks
- [x] `run_at` is stored as `timestamptz` and preserved across restarts.
- [x] Status transitions from `delayed` -> `active` -> `completed`.
- [x] `updated_at` is updated on transition.

## API / Worker Checks
- [x] Worker poll query correctly filters `run_at <= now()`.
- [x] `GET /jobs/:id` reflects `delayed` status immediately after enqueue.

## Integration Checks
- [x] Delay behavior verified with real PostgreSQL clock.
- [x] Worker started before a delayed job still picks it once the delay passes.
- [x] Delayed jobs and non-delayed jobs coexist in the same queue.

## Sign-Off
- [x] All boxes above checked
- [x] state.md updated
- [x] No jobs processed before their scheduled time
