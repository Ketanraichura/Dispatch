# Verification — Enqueue Jobs

> Agent cannot mark this feature complete until every box is checked.
> No exceptions.

## Functional Checks
- [ ] `POST /jobs` with valid input returns `201` and a UUID `id`.
- [ ] Enqueued job appears in the database with status `pending`.
- [ ] Default `maxAttempts` is `3` when `options.maxAttempts` is omitted.
- [ ] `options.maxAttempts` overrides the default.
- [ ] `options.delayMs` creates a job with status `delayed` and future `runAt`.

## Edge Case Checks
- [ ] Missing `queue` returns `400`.
- [ ] Empty `queue` returns `400`.
- [ ] Invalid JSON payload returns `400`.
- [ ] Payload over 1 MB returns `413`.

## Data Checks
- [ ] Data saves correctly in the `jobs` table.
- [ ] Data persists after API restart.
- [ ] `createdAt` and `updatedAt` are set automatically.

## API / Worker Checks
- [ ] Response shape matches the documented contract.
- [ ] No internal error details are leaked in error responses.
- [ ] Endpoint is reachable from a client inside the Docker network.

## Integration Checks
- [ ] Real PostgreSQL backend (not mocked).
- [ ] Healthcheck endpoint passes before enqueue is tested.
- [ ] API recovers gracefully after PostgreSQL restart.

## Sign-Off
- [ ] All boxes above checked
- [ ] state.md updated
- [ ] No unhandled exceptions in logs
