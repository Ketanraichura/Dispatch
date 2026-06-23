# Verification — Enqueue Jobs

> Agent cannot mark this feature complete until every box is checked.
> No exceptions.

## Functional Checks
- [x] `POST /jobs` with valid input returns `201` and a UUID `id`.
- [x] Enqueued job appears in the database with status `pending`.
- [x] Default `maxAttempts` is `3` when `options.maxAttempts` is omitted.
- [x] `options.maxAttempts` overrides the default.
- [x] `options.delayMs` creates a job with status `delayed` and future `runAt`.

## Edge Case Checks
- [x] Missing `queue` returns `400`.
- [x] Empty `queue` returns `400`.
- [x] Invalid JSON payload returns `400`.
- [x] Payload over 1 MB returns `413`.

## Data Checks
- [x] Data saves correctly in the `jobs` table.
- [x] Data persists after API restart.
- [x] `createdAt` and `updatedAt` are set automatically.

## API / Worker Checks
- [x] Response shape matches the documented contract.
- [x] No internal error details are leaked in error responses.
- [x] Endpoint is reachable from a client inside the Docker network.

## Integration Checks
- [x] Real PostgreSQL backend (not mocked).
- [x] Healthcheck endpoint passes before enqueue is tested.
- [x] API recovers gracefully after PostgreSQL restart.

## Sign-Off
- [x] All boxes above checked
- [x] state.md updated
- [x] No unhandled exceptions in logs
