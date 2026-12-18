/** Bindings and variables of the Worker, configured in wrangler.jsonc and .dev.vars. */

export interface AiRunOptions {
  signal?: AbortSignal;
  /** Fail at once when the model has no free capacity, instead of waiting in a queue. */
  rejectIfBusy?: boolean;
}

/** The only method of the Workers AI binding that we use. Tests replace it with a fake. */
export interface AiBinding {
  run(model: string, inputs: Record<string, unknown>, options?: AiRunOptions): Promise<unknown>;
}

export interface Env {
  AI: AiBinding;
  RATE_LIMITER: { limit(options: { key: string }): Promise<{ success: boolean }> };
  /** Comma-separated origins of the pages that may call the API. */
  ALLOWED_ORIGINS: string;
  /** "mock" returns a synthetic answer and uses no neurons. Anything else calls the model. */
  AI_MODE: string;
  AI_MODEL: string;
  /** Commit of the deployed code, set by "npm run deploy:api". */
  VERSION?: string;
  /** "true" only in .dev.vars: lets the benchmark script choose the model. */
  ALLOW_MODEL_OVERRIDE?: string;
}
