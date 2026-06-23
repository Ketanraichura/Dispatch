# Sprint 3 — Days 5-6

## Goal
Add delayed job execution, lease recovery for crashed workers, and heartbeat protection for long-running jobs.

## Features to Complete
- Delayed job execution (claim query picks delayed jobs when run_at passes)
- Lease recovery (claim query reclaims expired active jobs)
- Heartbeat system (extend lease while processing)

## Tasks
1. ✅ Add heartbeatJob() to src/db.ts
2. ✅ Add heartbeat logic to src/worker.ts (setInterval + clearInterval in finally)
3. ✅ Add HEARTBEAT_INTERVAL_MS to docker-compose.yml (default 60s)
4. ✅ Add test-slow handler to src/handlers.ts for verification
5. ✅ Rebuild and restart services
6. ✅ Verify delayed jobs don't run early
7. ✅ Verify delayed jobs run after scheduled time
8. ✅ Verify worker crash → recovery (lease expiry → reclaim)
9. ✅ Verify expired lease → reclamation
10. ✅ Verify long-running job protected by heartbeat
11. ✅ Verify no duplicate processing (2 workers, 10 jobs, 0 duplicates)
12. ✅ Update documentation (state.md, decisions.md, architecture, verification files)

## Definition of Done
- [x] Delayed jobs are not picked before runAt
- [x] Delayed jobs are picked after runAt passes
- [x] Worker crash leaves job in active; reclaimed after lease expiry
- [x] Heartbeat extends locked_until during processing
- [x] Long-running jobs (>5 min) survive via heartbeat
- [x] No duplicate processing across concurrent workers
- [x] All verification checklists fully checked
- [x] state.md updated

## Verification Results
- Delayed: 60s delay job stayed delayed until runAt, then completed ✓
- Crash recovery: Worker restarted, reclaimed expired lease (attempt incremented) ✓
- Heartbeat: locked_until extended by 5s increments (tested with 5s heartbeat) ✓
- No duplicates: 10 jobs, 2 workers, all attempts=1, zero duplicates ✓
