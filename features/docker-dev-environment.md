# Feature — Docker Development Environment

## Goal
Provide a one-command local environment with PostgreSQL and the application services.

## User Story
As a developer, I want to run `docker compose up` and have a working database and app so that I can develop without installing PostgreSQL locally.

## Requirements
- `docker-compose.yml` defines a PostgreSQL service.
- `Dockerfile` builds the Node.js/TypeScript application.
- API and worker services can be started from the compose file or local commands.
- PostgreSQL data persists across container restarts using a volume.
- A healthcheck ensures the API waits for PostgreSQL to be ready.

## Edge Cases
- Port `5432` already in use on host: compose chooses an alternate port or documents the conflict.
- PostgreSQL is slow to start: app retries connections until it succeeds.
- Container restart does not lose existing jobs.

## Dependencies
- None.

## API / Data Needed
- Environment variables: `DATABASE_URL`, `PORT`, `POLL_INTERVAL_MS`, `WORKER_ID`.

## Affected Files
*(Fill as you build)*
- `Dockerfile`
- `docker-compose.yml`
- `.env.example`

## Notes
- Use `node:20-alpine` or `node:20-slim` base image.
- Keep compose simple: one database, one API, one worker for the first version.
