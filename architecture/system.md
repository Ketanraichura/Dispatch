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
       │         poll: oldest pending job with run_at <= now()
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
| Workers | Poll for available jobs, lock them, execute handlers, update outcomes. |
| Handlers | User-registered async functions that do the actual business work. |

## Concurrency Model

- A job is picked by one worker at a time using `SELECT ... FOR UPDATE SKIP LOCKED` inside a transaction.
- While active, the row holds `worker_id` and a `locked_until` timestamp.
- If the worker dies, the lock expires and another worker can pick the job on a later poll.
- Workers are stateless; they only know the handler map and the DSN.
