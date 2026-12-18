/** Request parameters that differ between the models. */
interface ModelConfig {
  params: Record<string, unknown>;
  /** Added when the answer must be JSON, for models that support it. */
  jsonParams?: Record<string, unknown>;
}

/**
 * Enough for the longest correct answer, with a reserve. A model that cannot stop is cut off
 * early enough to be asked again. The default limit of 256 would cut every answer.
 */
const MAX_OUTPUT_TOKENS = 1500;

const MODELS: Record<string, ModelConfig> = {
  '@cf/google/gemma-4-26b-a4b-it': {
    params: {
      max_completion_tokens: MAX_OUTPUT_TOKENS,
      chat_template_kwargs: { enable_thinking: false }, // reasoning would cost time and neurons
    },
    jsonParams: { response_format: { type: 'json_object' } },
  },
  '@cf/mistralai/mistral-small-3.1-24b-instruct': {
    params: { max_tokens: MAX_OUTPUT_TOKENS },
  },
  '@cf/openai/gpt-oss-120b': {
    params: { max_tokens: MAX_OUTPUT_TOKENS },
  },
  '@cf/zai-org/glm-4.7-flash': {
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
