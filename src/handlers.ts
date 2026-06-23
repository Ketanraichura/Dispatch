export type Handler = (payload: Record<string, unknown>, job: { id: string; attempts: number }) => Promise<void>;

const handlers = new Map<string, Handler>();

export function register(queue: string, handler: Handler): void {
  handlers.set(queue, handler);
}

export function getHandler(queue: string): Handler | undefined {
  return handlers.get(queue);
}

// ponytail: default handler for unregistered queues — log and succeed
register("__default__", async (payload, job) => {
  console.log(`[default] job ${job.id} payload:`, JSON.stringify(payload));
});

// test handler: always fails (for retry verification)
register("test-fail", async (_payload, job) => {
  throw new Error(`test-fail handler intentionally failed for job ${job.id}`);
});

// test handler: sleeps for N ms (for crash/heartbeat/lease tests)
register("test-slow", async (payload, job) => {
  const ms = Number(payload.ms) || 120000;
  console.log(`[test-slow] job ${job.id} sleeping ${ms}ms`);
  await new Promise((r) => setTimeout(r, ms));
  console.log(`[test-slow] job ${job.id} done`);
});
