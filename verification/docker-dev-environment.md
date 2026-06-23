# Verification — Docker Development Environment

> Agent cannot mark this feature complete until every box is checked.
> No exceptions.

## Functional Checks
- [x] `docker compose up --build` starts without errors.
- [x] PostgreSQL container is healthy and reachable.
- [x] API container can connect to PostgreSQL on startup.
- [x] Worker container can connect to PostgreSQL on startup.
- [x] Running a test job through the API succeeds end-to-end.

## Edge Case Checks
- [x] Stopping and restarting compose preserves existing jobs.
- [x] API waits and retries if PostgreSQL is not yet ready.
- [x] Worker waits and retries if PostgreSQL is not yet ready.
- [x] Build succeeds from a clean clone.

## Data Checks
- [x] `jobs` table exists after compose starts.
- [x] Data written before a restart is still readable after restart.

## API / Worker Checks
- [x] API logs show successful startup and healthcheck.
- [x] Worker logs show successful polling without database errors.

## Integration Checks
- [x] End-to-end test from host via exposed API port succeeds.
- [x] Container network allows API and worker to reach PostgreSQL.

## Sign-Off
- [x] All boxes above checked
- [x] state.md updated
- [x] No manual PostgreSQL installation required for a teammate to run the project
