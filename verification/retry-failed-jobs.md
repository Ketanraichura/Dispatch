# Verification — Retry Failed Jobs

> Agent cannot mark this feature complete until every box is checked.
> No exceptions.

## Functional Checks
- [x] A job configured with `maxAttempts: 3` is retried twice after the initial failure.
- [x] After the final failure the job status is `failed`.
- [x] `attempts` increments after every pick, including retries.
- [x] `error_message` contains the latest failure reason.
- [x] Retry delay (`runAt`) is advanced by the configured amount (5s).

## Edge Case Checks
- [x] `maxAttempts: 1` fails on the first attempt and is never retried.
- [x] A handler that succeeds on the second attempt marks the job `completed`.
- [x] A handler that always fails reaches `failed` exactly after `maxAttempts`.
- [x] Retry still works after a worker crash and lease expiry.

## Data Checks
- [x] `attempts` never exceeds `max_attempts`.
- [x] `error_message` is cleared when a retry succeeds.
- [x] `updated_at` changes on every retry attempt.

## API / Worker Checks
- [x] Retry delay is applied from the configured value (5s).
- [x] Worker logs each retry attempt and final failure.

## Integration Checks
- [x] Retry behavior verified against real PostgreSQL.
- [x] No orphaned `active` jobs left after retries complete.
- [x] Concurrent workers do not retry the same job twice.

## Sign-Off
- [x] All boxes above checked
- [x] state.md updated
- [x] No unhandled promise rejections in logs
