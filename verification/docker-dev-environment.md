# Verification — Docker Development Environment

> Agent cannot mark this feature complete until every box is checked.
> No exceptions.

## Functional Checks
- [ ] `docker compose up --build` starts without errors.
- [ ] PostgreSQL container is healthy and reachable.
- [ ] API container can connect to PostgreSQL on startup.
- [ ] Worker container can connect to PostgreSQL on startup.
- [ ] Running a test job through the API succeeds end-to-end.

## Edge Case Checks
- [ ] Stopping and restarting compose preserves existing jobs.
- [ ] API waits and retries if PostgreSQL is not yet ready.
- [ ] Worker waits and retries if PostgreSQL is not yet ready.
- [ ] Build succeeds from a clean clone.

## Data Checks
- [ ] `jobs` table exists after compose starts.
- [ ] Data written before a restart is still readable after restart.

## API / Worker Checks
- [ ] API logs show successful startup and healthcheck.
- [ ] Worker logs show successful polling without database errors.

## Integration Checks
- [ ] End-to-end test from host via exposed API port succeeds.
- [ ] Container network allows API and worker to reach PostgreSQL.

## Sign-Off
- [ ] All boxes above checked
- [ ] state.md updated
- [ ] No manual PostgreSQL installation required for a teammate to run the project
