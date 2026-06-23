# Feature — Enqueue Jobs

## Goal
Allow clients to submit background jobs over HTTP and receive a durable job identifier.

## User Story
As a developer, I want to enqueue a job via HTTP so that long-running work is handled outside of the request/response cycle.

## Requirements
- Expose `POST /jobs` accepting `queue`, `payload`, and optional `options`.
- Validate that `queue` is a non-empty string and `payload` is valid JSON.
- Persist the job in PostgreSQL with status `pending` (or `delayed` if a delay is provided).
- Return `201 Created` with the job `id`, `status`, `queue`, `runAt`, and `createdAt`.
- Respect `options.maxAttempts` and `options.delayMs`.

## Edge Cases
- Missing or empty `queue` returns `400 Bad Request`.
- `payload` that is not valid JSON returns `400 Bad Request`.
- Payload size larger than 1 MB is rejected.
- Unsupported fields in `options` are ignored.

## Dependencies
- PostgreSQL `jobs` table exists.
- Docker development environment is running.

## API / Data Needed
- Endpoint: `POST /jobs`
- Writes: `jobs` table.
- Returns: new job row.

## Affected Files
*(Fill as you build)*
- `src/api.ts`
- `src/db.ts`
- `src/validation.ts`

## Notes
- The enqueue endpoint must not block on worker availability.
- Keep transaction scope small: a single insert.
