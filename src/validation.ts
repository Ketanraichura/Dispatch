export interface EnqueueRequest {
  queue: string;
  payload: Record<string, unknown>;
  options?: {
    maxAttempts?: number;
    delayMs?: number;
  };
}

export interface ValidationError {
  field: string;
  message: string;
}

const MAX_PAYLOAD_BYTES = 1_048_576; // 1 MB

export function validateEnqueue(body: unknown): {
  ok: true;
  data: EnqueueRequest;
} | {
  ok: false;
  status: number;
  errors: ValidationError[];
} {
  if (!body || typeof body !== "object") {
    return { ok: false, status: 400, errors: [{ field: "body", message: "Request body is required" }] };
  }

  const { queue, payload, options } = body as Record<string, unknown>;
  const errors: ValidationError[] = [];

  // queue
  if (typeof queue !== "string" || queue.trim().length === 0) {
    errors.push({ field: "queue", message: "queue is required and must be a non-empty string" });
  } else if (queue.length > 128) {
    errors.push({ field: "queue", message: "queue must be 128 characters or fewer" });
  }

  // payload
  if (payload === undefined || payload === null) {
    errors.push({ field: "payload", message: "payload is required" });
  } else if (typeof payload !== "object") {
    errors.push({ field: "payload", message: "payload must be a JSON object" });
  }

  // options validation
  if (options !== undefined && options !== null) {
    if (typeof options !== "object") {
      errors.push({ field: "options", message: "options must be an object" });
    } else {
      const opts = options as Record<string, unknown>;
      if (opts.maxAttempts !== undefined) {
        if (typeof opts.maxAttempts !== "number" || opts.maxAttempts < 1 || !Number.isInteger(opts.maxAttempts)) {
          errors.push({ field: "options.maxAttempts", message: "maxAttempts must be an integer >= 1" });
        }
      }
      if (opts.delayMs !== undefined) {
        if (typeof opts.delayMs !== "number" || opts.delayMs < 0 || !Number.isInteger(opts.delayMs)) {
          errors.push({ field: "options.delayMs", message: "delayMs must be a non-negative integer" });
        }
      }
    }
  }

  if (errors.length > 0) {
    return { ok: false, status: 400, errors };
  }

  return {
    ok: true,
    data: {
      queue: (queue as string).trim(),
      payload: payload as Record<string, unknown>,
      options: options as EnqueueRequest["options"],
    },
  };
}
