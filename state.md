# State — Distributed Job Queue

> This file is the single source of truth when context compacts.
> Agent reads this first. Always keep it current.

Last Updated: 2026-06-24
Current Sprint: 1

---

## Completed
- Discovery skeleton generated
- Stack and architecture decided
- Project initialized (package.json, tsconfig.json, .gitignore)
- Jobs table migration created and applied
- Migration runner (db/migrate.ts)
- DB connection pool (src/db.ts)
- Validation module (src/validation.ts)
- API: GET /health, POST /jobs, GET /jobs/:id
- Docker: Dockerfile, docker-compose.yml
- PostgreSQL service with healthcheck
- API runs on port 3001 (3000 was occupied)
- Docker Compose up and verified

## In Progress
- Sprint 1 verification (consume-jobs feature stub only)

## Blocked
- Nothing

## Next Up
- Sprint 2: Implement worker consume logic (FOR UPDATE SKIP LOCKED)
- Sprint 2: Retry failed jobs
- Sprint 2: Delayed jobs refinement
- Sprint 2: GET /jobs/:id full integration

## Known Issues
- Port 3000 occupied on host; API uses 3001

## Decisions Made This Sprint
- Stack: Node.js + TypeScript + Express + `pg` + PostgreSQL + Docker
- PostgreSQL used as both job store and queue transport
- Worker uses polling with `FOR UPDATE SKIP LOCKED`
- No Redis, no ORM, no auth for this version
- API port: 3001 (3000 occupied)

## What The Agent Should Know Right Now
- All services running via `docker compose up -d`
- API at localhost:3001, Postgres at localhost:5432
- Worker is a stub; no consume logic yet
- Verify: `curl http://localhost:3001/health`
- Enqueue: `curl -X POST http://localhost:3001/jobs -H "Content-Type: application/json" -d '{"queue":"test","payload":{"key":"val"}}'`
