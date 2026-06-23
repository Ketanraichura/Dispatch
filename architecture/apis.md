# Architecture — APIs

## External APIs

This project has **no external API dependencies** in the first version. All APIs are internal HTTP endpoints provided by the application.

## Internal HTTP API

### `POST /jobs`

Enqueue a new background job.

**Request body:**
```json
{
  "queue": "emails",
  "payload": { "to": "user@example.com", "subject": "Hello" },
  "options": {
    "maxAttempts": 3,
    "delayMs": 60000
  }
}
```

**Response 201:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "delayed",
  "queue": "emails",
  "runAt": "2026-06-24T12:01:00.000Z",
  "createdAt": "2026-06-24T12:00:00.000Z"
}
```

**Validation rules:**
- `queue` is required, non-empty string ≤ 128 chars.
- `payload` is required, must be valid JSON.
- `options.maxAttempts` optional, integer ≥ 1, defaults to 3.
- `options.delayMs` optional, integer ≥ 0, defaults to 0.

**Fallbacks for API unavailability:** N/A — this is the API. If the service is down, callers must retry.

---

### `GET /jobs/:id`

Fetch the current state of a job.

**Response 200:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "queue": "emails",
  "payload": { "to": "user@example.com", "subject": "Hello" },
  "status": "active",
  "attempts": 1,
  "maxAttempts": 3,
  "runAt": "2026-06-24T12:00:00.000Z",
  "lockedUntil": "2026-06-24T12:05:00.000Z",
  "errorMessage": null,
  "createdAt": "2026-06-24T12:00:00.000Z",
  "updatedAt": "2026-06-24T12:00:01.000Z"
}
```

**Response 404:** Job not found.

---

### `GET /stats`

Return aggregate job counts by status.

**Response 200:**
```json
{
  "pending": 12,
  "active": 2,
  "completed": 150,
  "failed": 3,
  "delayed": 4
}
```

**Implementation:** `SELECT status, count(*)::int FROM jobs GROUP BY status`
**Error Response 503:** `{ "error": "Database unavailable" }`

## Worker Internal Interface

Workers do not expose HTTP. They call:

```ts
worker.register('emails', async (payload, job) => { ... });
worker.start();
worker.stop();
```
