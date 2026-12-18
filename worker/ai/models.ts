/** What differs between the models: request parameters and the price in neurons. */
interface ModelConfig {
  /** Neurons per million tokens, from the Workers AI price list. */
  neurons: { input: number; output: number };
  params: Record<string, unknown>;
  /** Added when the answer must be JSON, for models that support it. */
  jsonParams?: Record<string, unknown>;
}

/** Enough for 5 sentences, 25 amounts and 20 dates. The default limit of 256 would cut the JSON. */
const MAX_OUTPUT_TOKENS = 3000;

const MODELS: Record<string, ModelConfig> = {
  '@cf/google/gemma-4-26b-a4b-it': {
    neurons: { input: 9091, output: 27273 },
    params: {
      max_completion_tokens: MAX_OUTPUT_TOKENS,
      chat_template_kwargs: { enable_thinking: false }, // reasoning would cost time and neurons
    },
    jsonParams: { response_format: { type: 'json_object' } },
  },
  '@cf/mistralai/mistral-small-3.1-24b-instruct': {
    neurons: { input: 31876, output: 50488 },
    params: { max_tokens: MAX_OUTPUT_TOKENS },
  },
  '@cf/openai/gpt-oss-120b': {
    neurons: { input: 31818, output: 68182 },
    params: { max_tokens: MAX_OUTPUT_TOKENS },
  },
  '@cf/zai-org/glm-4.7-flash': {
    neurons: { input: 5500, output: 36400 },
    params: {
      max_tokens: MAX_OUTPUT_TOKENS,
      chat_template_kwargs: { enable_thinking: false },
    },
  },
};

export const MODEL_IDS = Object.keys(MODELS);

export function getModel(id: string): ModelConfig {
  const config = MODELS[id];
  if (!config) throw new Error(`Model not configured: ${id}`);
  return config;
}

/** The daily free limit is counted in neurons, so every result says how many it used. */
export function neuronsUsed(id: string, inputTokens: number, outputTokens: number): number {
  const { input, output } = getModel(id).neurons;
  const neurons = (inputTokens * input + outputTokens * output) / 1_000_000;
  return Math.round(neurons * 10) / 10;
}
