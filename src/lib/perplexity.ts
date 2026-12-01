import OpenAI from "openai";

// Perplexity Router: frontier models (OpenAI, Anthropic, Google, Perplexity...) behind one
// OpenAI-compatible endpoint, so the model can change without changing provider. No web search.
// The model id must come from GET /router/v1/models for this key: unlisted ids fail with a 400.
const BASE_URL = "https://api.perplexity.ai/router/v1";
const DEFAULT_MODEL = "perplexity/glm-5.3-flash";

let client: OpenAI | null = null;

// Null when PERPLEXITY_API_KEY is not set: AI suggestions are a convenience, never required.
export function getRouterClient() {
  if (!process.env.PERPLEXITY_API_KEY) return null;
  client ??= new OpenAI({ apiKey: process.env.PERPLEXITY_API_KEY, baseURL: BASE_URL });
  return client;
}

export const routerModel = () => process.env.PERPLEXITY_MODEL || DEFAULT_MODEL;
