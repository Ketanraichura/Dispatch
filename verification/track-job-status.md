# Verification — Track Job Status

> Agent cannot mark this feature complete until every box is checked.
> No exceptions.

## Functional Checks
- [ ] `GET /jobs/:id` returns the job with all documented fields.
- [ ] Status changes are reflected on subsequent reads.
- [ ] A completed job returns status `completed`.
- [ ] A failed job returns status `failed` and the latest `errorMessage`.

## Edge Case Checks
- [ ] Invalid UUID returns `400`.
- [ ] Non-existent job returns `404`.
- [ ] Job in `active` state includes `lockedUntil` and `workerId`.
- [ ] Deleted job returns `404`.

## Data Checks
- [ ] Returned payload matches what was enqueued.
- [ ] Timestamps are ISO-8601 strings with timezone.
- [ ] `attempts` and `maxAttempts` are returned as integers.

## API / Worker Checks
- [ ] Endpoint responds within 200 ms for an indexed lookup.
- [ ] Response shape matches the documented contract.
- [ ] No database query details leak in errors.

## Integration Checks
- [ ] Works against real PostgreSQL.
- [ ] Works after API restart.
- [ ] Works for jobs created by both API and direct inserts.

## Sign-Off
- [ ] All boxes above checked
- [ ] state.md updated
- [ ] No regressions in enqueue endpoint
