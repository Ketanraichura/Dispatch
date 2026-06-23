# Verification — Delayed Jobs

> Agent cannot mark this feature complete until every box is checked.
> No exceptions.

## Functional Checks
- [ ] `POST /jobs` with `delayMs: 5000` returns status `delayed` and future `runAt`.
- [ ] The delayed job is not picked before `runAt`.
- [ ] The delayed job is picked and completed after `runAt` passes.
- [ ] `delayMs: 0` creates a job with status `pending` and `runAt` approximately equal to `createdAt`.

## Edge Case Checks
- [ ] Negative `delayMs` returns `400`.
- [ ] Very large `delayMs` (e.g., days) is accepted and scheduled correctly.
- [ ] System restart does not lose the delayed schedule.
- [ ] Multiple delayed jobs are processed in `runAt` order.

## Data Checks
- [ ] `run_at` is stored as `timestamptz` and preserved across restarts.
- [ ] Status transitions from `delayed` -> `active` -> `completed`.
- [ ] `updated_at` is updated on transition.

## API / Worker Checks
- [ ] Worker poll query correctly filters `run_at <= now()`.
- [ ] `GET /jobs/:id` reflects `delayed` status immediately after enqueue.

## Integration Checks
- [ ] Delay behavior verified with real PostgreSQL clock.
- [ ] Worker started before a delayed job still picks it once the delay passes.
- [ ] Delayed jobs and non-delayed jobs coexist in the same queue.

## Sign-Off
- [ ] All boxes above checked
- [ ] state.md updated
- [ ] No jobs processed before their scheduled time
