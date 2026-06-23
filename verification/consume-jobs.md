# Verification — Consume Jobs

> Agent cannot mark this feature complete until every box is checked.
> No exceptions.

## Functional Checks
- [ ] A pending job is picked up by a worker and marked `active`.
- [ ] Handler runs and receives the job payload.
- [ ] After success, the job is marked `completed`.
- [ ] After handler error, the failure path updates `error_message` and triggers retry logic.
- [ ] Two workers running concurrently do not execute the same job twice.

## Edge Case Checks
- [ ] Worker with no jobs polls continuously without errors.
- [ ] Handler that throws is caught; uncaught exception does not crash the worker.
- [ ] Killing a worker mid-job leaves the job in `active`; after `locked_until` expires, another worker re-picks it.
- [ ] A job with `runAt` in the future is ignored until the time passes.

## Data Checks
- [ ] `attempts` is incremented each time a job is picked.
- [ ] `worker_id` and `locked_until` are set during active state and cleared afterward.
- [ ] `updated_at` changes on every status transition.

## API / Worker Checks
- [ ] Worker starts and stops cleanly.
- [ ] Worker logs show polling and result of each picked job.
- [ ] Poll interval is configurable via environment variable.

## Integration Checks
- [ ] Worker uses real PostgreSQL (not mocked).
- [ ] Worker works when started before and after the API enqueues jobs.
- [ ] Worker process exits gracefully on SIGTERM after finishing the current job.

## Sign-Off
- [ ] All boxes above checked
- [ ] state.md updated
- [ ] No worker process crashes during test run
