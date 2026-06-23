# Feature — Track Job Status

## Goal
Provide visibility into the lifecycle of a job through an HTTP endpoint.

## User Story
As a developer, I want to query the status of a job so that I can monitor whether it completed, failed, or is still queued.

## Requirements
- Expose `GET /jobs/:id` returning the full job record.
- Return `404` if the job does not exist.
- Fields include: `id`, `queue`, `payload`, `status`, `attempts`, `maxAttempts`, `runAt`, `lockedUntil`, `errorMessage`, `createdAt`, `updatedAt`.
- Status is eventual-consistency-on-read; it reflects the latest database state.

## Edge Cases
- Invalid UUID format returns `400`.
- Job deleted or pruned returns `404`.
- Job currently `active` shows `worker_id` and `locked_until`.
- Job that failed shows the latest `error_message`.

## Dependencies
- Enqueue Jobs feature.
- PostgreSQL `jobs` table.

## API / Data Needed
- Endpoint: `GET /jobs/:id`
- Reads: `jobs` table.

## Affected Files
*(Fill as you build)*
- `src/api.ts`
- `src/db.ts`

## Notes
- Keep this endpoint lightweight; primarily used by clients to poll progress.
- Do not expose internal worker metadata beyond `worker_id`.
