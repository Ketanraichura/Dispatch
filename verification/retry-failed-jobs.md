# Verification — Retry Failed Jobs

> Agent cannot mark this feature complete until every box is checked.
> No exceptions.

## Functional Checks
- [ ] A job configured with `maxAttempts: 3` is retried twice after the initial failure.
- [ ] After the final failure the job status is `failed`.
- [ ] `attempts` increments after every pick, including retries.
- [ ] `error_message` contains the latest failure reason.
- [ ] Retry delay (`runAt`) is advanced by the configured amount.

## Edge Case Checks
- [ ] `maxAttempts: 1` fails on the first attempt and is never retried.
- [ ] A handler that succeeds on the second attempt marks the job `completed`.
- [ ] A handler that always fails reaches `failed` exactly after `maxAttempts`.
- [ ] Retry still works after a worker crash and lease expiry.

## Data Checks
- [ ] `attempts` never exceeds `max_attempts`.
- [ ] `error_message` is cleared when a retry succeeds.
- [ ] `updated_at` changes on every retry attempt.

## API / Worker Checks
- [ ] Retry delay is applied from the configured value.
- [ ] Worker logs each retry attempt and final failure.

## Integration Checks
- [ ] Retry behavior verified against real PostgreSQL.
- [ ] No orphaned `active` jobs left after retries complete.
- [ ] Concurrent workers do not retry the same job twice.

## Sign-Off
- [ ] All boxes above checked
- [ ] state.md updated
- [ ] No unhandled promise rejections in logs
