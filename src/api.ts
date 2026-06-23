import express from "express";
import pool from "./db.js";
import { validateEnqueue } from "./validation.js";

const app = express();
app.use(express.json({ limit: "2mb" }));

// ---------- Health ----------

app.get("/health", async (_req, res) => {
  try {
    const { rows } = await pool.query("SELECT now() AS time");
    res.json({ status: "ok", db: "connected", time: rows[0].time });
  } catch {
    res.status(503).json({ status: "error", db: "disconnected" });
  }
});

// ---------- Enqueue ----------

app.post("/jobs", async (req, res) => {
  const result = validateEnqueue(req.body);
  if (!result.ok) {
    res.status(result.status).json({ errors: result.errors });
    return;
  }

  const { queue, payload, options } = result.data;
  const maxAttempts = options?.maxAttempts ?? 3;
  const delayMs = options?.delayMs ?? 0;
  const isDelayed = delayMs > 0;

  const { rows } = await pool.query(
    `INSERT INTO jobs (queue_name, payload, max_attempts, run_at, status)
     VALUES ($1, $2, $3, now() + interval '1 millisecond' * $4, $5)
     RETURNING id, status, queue_name, run_at, created_at`,
    [queue, JSON.stringify(payload), maxAttempts, delayMs, isDelayed ? "delayed" : "pending"]
  );

  const job = rows[0];
  res.status(201).json({
    id: job.id,
    status: job.status,
    queue: job.queue_name,
    runAt: job.run_at,
    createdAt: job.created_at,
  });
});

// ---------- Stats ----------

app.get("/stats", async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT status, count(*)::int AS count
      FROM jobs
      GROUP BY status
    `);
    const stats: Record<string, number> = {};
    for (const r of rows) stats[r.status] = r.count;
    res.json({
      pending: stats.pending ?? 0,
      active: stats.active ?? 0,
      delayed: stats.delayed ?? 0,
      completed: stats.completed ?? 0,
      failed: stats.failed ?? 0,
    });
  } catch {
    res.status(503).json({ error: "Database unavailable" });
  }
});

// ---------- Get job ----------

app.get("/jobs/:id", async (req, res) => {
  const { id } = req.params;
  const { rows } = await pool.query(
    `SELECT id, queue_name, payload, status, attempts, max_attempts,
            run_at, locked_until, worker_id, error_message, created_at, updated_at
     FROM jobs WHERE id = $1`,
    [id]
  );

  if (rows.length === 0) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  const j = rows[0];
  res.json({
    id: j.id,
    queue: j.queue_name,
    payload: j.payload,
    status: j.status,
    attempts: j.attempts,
    maxAttempts: j.max_attempts,
    runAt: j.run_at,
    lockedUntil: j.locked_until,
    workerId: j.worker_id,
    errorMessage: j.error_message,
    createdAt: j.created_at,
    updatedAt: j.updated_at,
  });
});

// ---------- Start ----------

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`API listening on :${PORT}`);
});
