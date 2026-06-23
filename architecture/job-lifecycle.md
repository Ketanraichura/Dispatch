# Architecture — Job Lifecycle

## State Machine

```
                    ┌─────────────────────────────────────────┐
                    │                                         │
                    ▼                                         │
              ┌──────────┐                                   │
  enqueue ──> │ pending  │ ─── claim ───> ┌──────────┐       │
              └──────────┘                │  active  │       │
                    ▲                     └────┬─────┘       │
                    │                          │             │
              ┌─────┴──────┐            ┌──────┴──────┐      │
              │  delayed   │            │             │      │
              └─────┬──────┘       complete()    fail()      │
                    │                  │             │        │
                    │                  ▼             ▼        │
                    │           ┌───────────┐  ┌─────────┐   │
                    └────────── │ completed │  │ failed  │   │
                     (run_at)   └───────────┘  └────┬────┘   │
                      still                    attempts      │
                      pending                < maxAttempts   │
                                                     │       │
                                                     ▼       │
                                               ┌─────────┐   │
                                               │ pending │ ──┘
                                               └─────────┘
                                              (retry with
                                               backoff)
```

## Status Definitions

| Status | Meaning |
|--------|---------|
| `pending` | Ready to be picked up by a worker. |
| `delayed` | Scheduled for future execution (`run_at` in the future). |
| `active` | Currently being processed by a worker. Has `locked_until` and `worker_id`. |
| `completed` | Successfully processed. Terminal state. |
| `failed` | Exhausted all retry attempts. Terminal state. |

## Transitions

| From | To | Trigger |
|------|----|---------|
| — | `pending` | `POST /jobs` (no delay) |
| — | `delayed` | `POST /jobs` (with `delayMs`) |
| `pending` | `active` | Worker claims job |
| `delayed` | `active` | Worker claims job (after `run_at`) |
| `active` | `completed` | Handler succeeds |
| `active` | `pending` | Handler fails, `attempts < maxAttempts` |
| `active` | `failed` | Handler fails, `attempts >= maxAttempts` |
| `active` | `active` | Worker reclaims after lease expiry (attempts++) |

## Key Invariants

1. A job in `active` state always has `locked_until` and `worker_id` set.
2. A job in `pending`/`delayed`/`completed`/`failed` state always has `locked_until = NULL` and `worker_id = NULL`.
3. `attempts` is incremented on every claim (including reclaims after lease expiry).
4. `error_message` is set on failure, cleared on completion.
5. `run_at` controls when a delayed job becomes claimable.
6. `locked_until` controls when an active job can be reclaimed by another worker.
