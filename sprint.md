# Sprint 1 — Days 1-2

## Goal
Get a working local development environment and the simplest possible enqueue/consume loop running.

## Features to Complete
- Docker Development Environment
- Enqueue Jobs
- Consume Jobs (core happy path; retries start in Sprint 2)

## Tasks
1. Initialize Node.js project with TypeScript, Express, `pg`, `tsx`, and build scripts.
2. Write `Dockerfile` and `docker-compose.yml` with PostgreSQL, API, and worker services.
3. Create the `jobs` table migration/schema.
4. Implement `POST /jobs` endpoint with validation.
5. Implement worker polling loop using `FOR UPDATE SKIP LOCKED`.
6. Register a sample handler and confirm a job is picked and marked `completed`.
7. Add a basic healthcheck endpoint.
8. Update `state.md` and `decisions.md` with any Day 1-2 decisions.

## Definition of Done
- [ ] `docker compose up --build` starts all services successfully.
- [ ] `POST /jobs` creates a job and returns a valid response.
- [ ] Worker picks the job and marks it `completed`.
- [ ] `GET /jobs/:id` reflects the final status.
- [ ] Verification checklists for Docker Development Environment and Enqueue Jobs are fully checked.
- [ ] Consume Jobs verification is at least 80% checked (retries verified in Sprint 2).
- [ ] state.md is updated.

## Risks This Sprint
- PostgreSQL connection/race conditions during compose startup.
- Row-lock polling behavior surprises in local testing.

## Next Sprint Preview
Sprint 2 (Days 3-4) will add retries, delayed jobs, and the status endpoint integration.
