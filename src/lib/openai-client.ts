import OpenAI from 'openai';

export interface ResolvedOpenAIConfig {
  apiKey: string | null;
  strategistModel: string;
  composerModel: string;
  visionModel: string;
  imageModel: string;
  embeddingModel: string;
}

export const DEFAULT_OPENAI_MODELS = {
  strategistModel: process.env.OPENAI_MODEL_STRATEGIST || 'gpt-6.2-astra',
  composerModel: process.env.OPENAI_MODEL_COMPOSER || 'gpt-6.2-sol',
  visionModel: process.env.OPENAI_MODEL_VISION || 'gpt-6.2-sol',
  imageModel: process.env.OPENAI_MODEL_IMAGE || 'gpt-image-2.6-flare',
  embeddingModel: process.env.OPENAI_MODEL_EMBEDDING || 'text-embedding-3-small',
};

export function resolveOpenAIConfigFromRequest(request: Request): ResolvedOpenAIConfig {
  const headerKey = request.headers.get('x-openai-api-key')?.trim() || '';
  const envKey = process.env.OPENAI_API_KEY?.trim() || '';
  const apiKey = headerKey || envKey || null;

  return {
    apiKey,
    strategistModel:
      request.headers.get('x-openai-strategist-model')?.trim() ||
      DEFAULT_OPENAI_MODELS.strategistModel,
    composerModel:
      request.headers.get('x-openai-composer-model')?.trim() ||
      DEFAULT_OPENAI_MODELS.composerModel,
    visionModel:
      request.headers.get('x-openai-vision-model')?.trim() ||
      DEFAULT_OPENAI_MODELS.visionModel,
    imageModel:
      request.headers.get('x-openai-image-model')?.trim() ||
      DEFAULT_OPENAI_MODELS.imageModel,
    embeddingModel:
      request.headers.get('x-openai-embedding-model')?.trim() ||
      DEFAULT_OPENAI_MODELS.embeddingModel,
  };
}

export function createOpenAIClientFromRequest(request: Request): {
  client: OpenAI | null;
  config: ResolvedOpenAIConfig;
} {
  const config = resolveOpenAIConfigFromRequest(request);
  if (!config.apiKey) {
    return { client: null, config };
  }
  const client = new OpenAI({
    apiKey: config.apiKey,
  });
  return { client, config };
}
