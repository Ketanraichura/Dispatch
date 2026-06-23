# assumptions.md — Distributed Job Queue

> Most projects die here — not in code.
> List every assumption. Validate early.

---

## Assumption: PostgreSQL is acceptable as the queue transport
**We believe:** Polling PostgreSQL with row locks will perform well enough for a demonstration and small-scale deployment.
**Validation:** Run workers concurrently and measure latency/pickup time under 100 queued jobs.
**When:** Sprint 2
**Status:** Untested
**If wrong:** Swap Postgres polling for `LISTEN/NOTIFY`, or add Redis as a transport while keeping Postgres for persistence.

---

## Assumption: Workers run in a trusted internal network
**We believe:** The API and workers will run inside the same Docker network / trusted environment, so transport-level auth is unnecessary.
**Validation:** Confirm deployment target. Review whether API port is exposed externally.
**When:** Sprint 1
**Status:** Untested
**If wrong:** Add API key middleware and per-worker credentials before exposing any port.

---

## Assumption: Job payloads fit in a JSONB column
**We believe:** Job payloads will be small JSON objects (under ~1 MB).
**Validation:** Add a size check at enqueue and log payload sizes during testing.
**When:** Sprint 1
**Status:** Untested
**If wrong:** Reject large payloads at the API or move payloads to object storage with a reference in the jobs table.

---

## Assumption: Jobs are idempotent or retry-safe
**We believe:** Handlers can be run more than once without corrupting state.
**Validation:** Document this requirement and write a retry test that proves a side-effect handler behaves correctly on the second attempt.
**When:** Sprint 2
**Status:** Untested
**If wrong:** Add a deduplication key or require handlers to be explicitly marked as idempotent

---

## Assumption: Worker crashes are rare enough for a lease timeout model
**We believe:** If a worker dies mid-job, a `locked_until` timestamp will eventually expire and another worker will pick the job up.
**Validation:** Kill a worker mid-job and verify the job is reprocessed after the lease expires.
**When:** Sprint 2
**Status:** Untested
**If wrong:** Shorten the lease interval and add a separate heartbeat table/process.

---

## Assumption: Fixed retry backoff is sufficient
**We believe:** A simple fixed delay between retries is enough for the demo; exponential backoff is not required.
**Validation:** Retry a flaky dependency with the configured delay and confirm acceptable recovery time.
**When:** Sprint 2
**Status:** Untested
**If wrong:** Implement exponential backoff with jitter and a maximum delay.

---

## Red Flags (assumptions that could kill the project)
- **PostgreSQL polling throughput:** If the expected load is much higher than a few jobs per second, row-level polling will become the bottleneck. The fallback is adding Redis/LISTEN/NOTIFY, but that changes the architecture.
- **Job idempotency:** If users enqueue non-idempotent jobs, retries will cause real-world damage (double emails, double charges). The fallback is strict deduplication controls, which adds significant scope.
