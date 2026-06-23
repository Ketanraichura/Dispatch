import { claimJob, completeJob, failJob, heartbeatJob, cleanupOldJobs } from "./db.js";
import { getHandler } from "./handlers.js";
import { hostname } from "node:os";

const WORKER_ID = process.env.WORKER_ID || `${hostname()}-${process.pid}`;
const POLL_INTERVAL_MS = Number(process.env.POLL_INTERVAL_MS) || 1000;
const HEARTBEAT_INTERVAL_MS = Number(process.env.HEARTBEAT_INTERVAL_MS) || 60000;
const CLEANUP_INTERVAL_MS = Number(process.env.CLEANUP_INTERVAL_MS) || 300000;

let running = true;

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function processJob(): Promise<boolean> {
  const job = await claimJob(WORKER_ID);
  if (!job) return false;

  const handler = getHandler(job.queue_name) || getHandler("__default__");
  if (!handler) {
    console.error(`[${WORKER_ID}] no handler for queue "${job.queue_name}", job ${job.id}`);
    await failJob(job.id, job.attempts, job.max_attempts, `No handler for queue "${job.queue_name}"`);
    return true;
  }

  console.log(`[${WORKER_ID}] picked job ${job.id} (queue=${job.queue_name}, attempt ${job.attempts}/${job.max_attempts})`);

  // start heartbeat
  const heartbeat = setInterval(async () => {
    try {
      await heartbeatJob(job.id, WORKER_ID);
    } catch {
      // heartbeat failure is non-fatal; lease may expire if DB is down
    }
  }, HEARTBEAT_INTERVAL_MS);

  try {
    await handler(job.payload, { id: job.id, attempts: job.attempts });
    await completeJob(job.id);
    console.log(`[${WORKER_ID}] completed job ${job.id}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[${WORKER_ID}] job ${job.id} failed: ${message}`);
    await failJob(job.id, job.attempts, job.max_attempts, message);
  } finally {
    clearInterval(heartbeat);
  }

  return true;
}

async function loop(): Promise<void> {
  console.log(`[${WORKER_ID}] starting (poll=${POLL_INTERVAL_MS}ms, heartbeat=${HEARTBEAT_INTERVAL_MS}ms, cleanup=${CLEANUP_INTERVAL_MS}ms)`);

  // periodic retention cleanup
  const cleanup = setInterval(async () => {
    try {
      const deleted = await cleanupOldJobs();
      if (deleted > 0) console.log(`[${WORKER_ID}] cleanup: deleted ${deleted} old jobs`);
    } catch {
      // cleanup failure is non-fatal
    }
  }, CLEANUP_INTERVAL_MS);

  while (running) {
    try {
      const didWork = await processJob();
      if (!didWork) await sleep(POLL_INTERVAL_MS);
    } catch (err) {
      console.error(`[${WORKER_ID}] poll error:`, err);
      await sleep(POLL_INTERVAL_MS);
    }
  }

  clearInterval(cleanup);
  console.log(`[${WORKER_ID}] stopped`);
}

// graceful shutdown
process.on("SIGTERM", () => { running = false; });
process.on("SIGINT", () => { running = false; });

loop();
