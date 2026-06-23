# Load Results (Sprint 4)

## Test Environment

- PostgreSQL 16 (Alpine, Docker)
- Node.js 20 (Alpine, Docker)
- Express + pg driver
- Single API instance, multiple worker instances
- Poll interval: 1s
- Lease duration: 5min
- Heartbeat interval: 60s

## Throughput Measurements

| Test | Jobs | Workers | Wall Time (s) | Throughput (jobs/sec) |
|------|------|---------|---------------|----------------------|
| 3a: 100 jobs, 2 workers | 100 | 2 | 1.132 | 88 |
| 3b: 100 jobs, 5 workers | 100 | 5 | 0.703 | 142 |

## Observations

1. **Scaling is sub-linear.** 2.5x more workers yielded 1.6x throughput. This is expected: PostgreSQL row locks and poll contention become the bottleneck at high concurrency.

2. **Enqueue throughput is fast.** 100 jobs enqueued in ~1s via sequential curl calls. The API is not the bottleneck.

3. **Poll interval dominates latency.** With 1s poll interval, the minimum latency between job enqueue and pickup is ~1s. Reducing POLL_INTERVAL_MS would improve latency but increase DB load.

4. **No duplicate processing.** All 200 jobs across both tests had `attempts=1`. FOR UPDATE SKIP LOCKED with explicit transactions works correctly.

## Projected Scalability

| Jobs | Workers | Estimated Throughput | Bottleneck |
|------|---------|---------------------|------------|
| 100 | 2-5 | 88-142 jobs/sec | Measured |
| 1,000 | 5-10 | ~100-200 jobs/sec | Poll contention |
| 10,000 | 10-20 | ~50-100 jobs/sec | Table scan, index |
| 100,000 | 20+ | ~10-50 jobs/sec | Table bloat, VACUUM |

**Note:** At 100K+ jobs, completed/failed job retention becomes critical. The cleanup system (JOB_RETENTION_HOURS=24) prevents unbounded growth.

## Latency Breakdown

| Phase | Latency |
|-------|---------|
| Enqueue (POST /jobs) | ~10ms |
| Poll interval | 1000ms (configurable) |
| Claim (FOR UPDATE SKIP LOCKED) | ~5ms |
| Handler execution | 0ms (default handler) |
| Complete (UPDATE) | ~5ms |
| **Total (no delay)** | **~1020ms** |

The poll interval is 98% of the total latency. For latency-sensitive use cases, reduce POLL_INTERVAL_MS.
