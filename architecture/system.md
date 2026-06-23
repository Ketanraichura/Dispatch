# Architecture — System Flow

## End-to-End Flow

```
┌─────────────┐      POST /jobs              ┌─────────────────┐
│   Client    │ ───────────────────────────> │   API Server    │
│  (app/curl) │                              │   (Express/TS)  │
└─────────────┘                              └────────┬────────┘
       │                                              │
       │ GET /jobs/:id                                │ INSERT INTO jobs
       │ <────────────────────────────────────────────┤ (status = pending/delayed)
       │                                              │
       │                                              ▼
       │                                       ┌─────────────┐
       │                                       │  PostgreSQL │
       │                                       │  jobs table │
       │                                       └──────┬──────┘
       │                                              │
       │◄─────────────────────────────────────────────┘
       │         returns status, attempts, error
       │
       │         poll: oldest pending/delayed/expired-active job
       │         FOR UPDATE SKIP LOCKED
       │        ┌───────────────────────┐
       └─────── │      Worker Pool      │
                │  (Node.js processes)  │
                └───────────┬───────────┘
                            │
                            │ UPDATE status = active, locked_until, worker_id
                            │
                            ▼
                    ┌───────────────┐
                    │ Handler exec  │
                    │ (user-defined)│
                    └───────┬───────┘
                            │
              success       │       failure
              ──────────────┼──────────────
                            │
                            ▼
        UPDATE status = completed          or     UPDATE status = pending,
                                                    run_at = now() + backoff,
                                                    attempts += 1,
                                                    error_message
                                                    if attempts >= max_attempts:
                                                    status = failed
```

## Components

| Component | Responsibility |
|-----------|----------------|
| API Server | Receives enqueue/status requests, validates input, writes/reads jobs table. |
| PostgreSQL | Persists jobs, acts as the queue, provides row-locking for safe work stealing. |
| Workers | Poll for available jobs, lock them, execute handlers, send heartbeats, update outcomes. |
| Handlers | User-registered async functions that do the actual business work. |

## Concurrency Model

- A job is picked by one worker at a time using `SELECT ... FOR UPDATE SKIP LOCKED` inside a transaction.
- While active, the row holds `worker_id` and a `locked_until` timestamp (lease = 5 minutes).
- Workers send heartbeats every `HEARTBEAT_INTERVAL_MS` (default 60s) to extend the lease.
- If the worker dies, the lease expires and another worker can pick the job on a later poll.
- Workers are stateless; they only know the handler map and the DSN.

## Lease Lifecycle

```
claim: locked_until = now() + 5min
  │
  ├─ heartbeat (every 60s): locked_until = now() + 5min
  │
  ├─ complete: locked_until = NULL, worker_id = NULL
  │
  └─ crash: locked_until never extended → expires → another worker reclaims
```
