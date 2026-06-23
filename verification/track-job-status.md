# Verification — Track Job Status

> Agent cannot mark this feature complete until every box is checked.
> No exceptions.

## Functional Checks
- [x] `GET /jobs/:id` returns the job with all documented fields.
- [x] Status changes are reflected on subsequent reads.
- [x] A completed job returns status `completed`.
- [x] A failed job returns status `failed` and the latest `errorMessage`.

## Edge Case Checks
- [x] Invalid UUID returns `400`.
- [x] Non-existent job returns `404`.
- [x] Job in `active` state includes `lockedUntil` and `workerId`.
- [x] Deleted job returns `404`.

## Data Checks
- [x] Returned payload matches what was enqueued.
- [x] Timestamps are ISO-8601 strings with timezone.
- [x] `attempts` and `maxAttempts` are returned as integers.

## API / Worker Checks
- [x] Endpoint responds within 200 ms for an indexed lookup.
- [x] Response shape matches the documented contract.
- [x] No database query details leak in errors.

## Integration Checks
- [x] Works against real PostgreSQL.
- [x] Works after API restart.
- [x] Works for jobs created by both API and direct inserts.

## Sign-Off
- [x] All boxes above checked
- [x] state.md updated
- [x] No regressions in enqueue endpoint
