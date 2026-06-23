# Verification — Consume Jobs

> Agent cannot mark this feature complete until every box is checked.
> No exceptions.

## Functional Checks
- [x] A pending job is picked up by a worker and marked `active`.
- [x] Handler runs and receives the job payload.
- [x] After success, the job is marked `completed`.
- [x] After handler error, the failure path updates `error_message` and triggers retry logic.
- [x] Two workers running concurrently do not execute the same job twice.

## Edge Case Checks
- [x] Worker with no jobs polls continuously without errors.
- [x] Handler that throws is caught; uncaught exception does not crash the worker.
- [x] Killing a worker mid-job leaves the job in `active`; after `locked_until` expires, another worker re-picks it.
- [x] A job with `runAt` in the future is ignored until the time passes.

## Data Checks
- [x] `attempts` is incremented each time a job is picked.
- [x] `worker_id` and `locked_until` are set during active state and cleared afterward.
- [x] `updated_at` changes on every status transition.

## API / Worker Checks
- [x] Worker starts and stops cleanly.
- [x] Worker logs show polling and result of each picked job.
- [x] Poll interval is configurable via environment variable.

## Integration Checks
- [x] Worker uses real PostgreSQL (not mocked).
- [x] Worker works when started before and after the API enqueues jobs.
- [x] Worker process exits gracefully on SIGTERM after finishing the current job.

## Sign-Off
- [x] All boxes above checked
- [x] state.md updated
- [x] No worker process crashes during test run
