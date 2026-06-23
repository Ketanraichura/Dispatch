# Architecture — Worker Lifecycle

## Worker Process Flow

```
                    ┌─────────────────────────────────────────────┐
                    │              Worker Start                   │
                    │  - Generate WORKER_ID (hostname-pid)        │
                    │  - Start cleanup interval                   │
                    └──────────────────┬──────────────────────────┘
                                       │
                                       ▼
                    ┌─────────────────────────────────────────────┐
                    │              Main Loop                      │
                    │  while (running) {                          │
                    │    didWork = processJob()                   │
                    │    if (!didWork) sleep(POLL_INTERVAL_MS)    │
                    │  }                                          │
                    └──────────────────┬──────────────────────────┘
                                       │
                         ┌─────────────┴─────────────┐
                         │                           │
                         ▼                           ▼
              ┌──────────────────┐        ┌──────────────────┐
              │  No Job Available │        │  Job Claimed     │
              │  - Sleep 1s       │        │  - BEGIN         │
              │  - Poll again     │        │  - SELECT ...    │
              └──────────────────┘        │    FOR UPDATE    │
                                          │    SKIP LOCKED   │
                                          │  - UPDATE active │
                                          │  - COMMIT        │
                                          └────────┬─────────┘
                                                   │
                                                   ▼
                                          ┌──────────────────┐
                                          │  Start Heartbeat │
                                          │  setInterval()   │
                                          │  every 60s       │
                                          └────────┬─────────┘
                                                   │
                                                   ▼
                                          ┌──────────────────┐
                                          │  Execute Handler │
                                          │  (user function) │
                                          └────────┬─────────┘
                                                   │
                                     ┌─────────────┴─────────────┐
                                     │                           │
                                     ▼                           ▼
                            ┌──────────────┐           ┌──────────────┐
                            │   Success    │           │   Failure    │
                            │ - complete() │           │ - fail()     │
                            │ - status =   │           │ - if retry:  │
                            │   completed  │           │   status =   │
                            └──────────────┘           │   pending    │
                                                       │ - if final:  │
                                                       │   status =   │
                                                       │   failed     │
                                                       └──────────────┘
                                                   │
                                                   ▼
                                          ┌──────────────────┐
                                          │  Stop Heartbeat  │
                                          │  clearInterval() │
                                          └────────┬─────────┘
                                                   │
                                                   ▼
                                          ┌──────────────────┐
                                          │  Return to Loop  │
                                          └──────────────────┘
```

## Graceful Shutdown

```
SIGTERM received
    │
    ▼
running = false
    │
    ▼
Current job finishes (handler completes)
    │
    ▼
clearInterval(heartbeat)
clearInterval(cleanup)
    │
    ▼
Worker exits
```

**Note:** Worker does NOT force-kill the current job. It finishes processing, then exits. The lease protects the job during shutdown.

## Cleanup Interval

```
Every CLEANUP_INTERVAL_MS (default 5min):
    │
    ▼
DELETE FROM jobs
WHERE status IN ('completed', 'failed')
AND updated_at < now() - interval '1 hour' * JOB_RETENTION_HOURS
```

## Environment Variables

| Variable | Default | Purpose |
|----------|---------|---------|
| `WORKER_ID` | `hostname-pid` | Unique worker identifier |
| `POLL_INTERVAL_MS` | `1000` | How often to poll for jobs |
| `HEARTBEAT_INTERVAL_MS` | `60000` | How often to extend lease |
| `CLEANUP_INTERVAL_MS` | `300000` | How often to clean old jobs |
| `JOB_RETENTION_HOURS` | `24` | How long to keep completed/failed jobs |
| `RETRY_DELAY_MS` | `5000` | Delay before retrying failed jobs |
