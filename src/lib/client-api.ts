import type { OpenAIConfigSettings } from './types';

export const SETTINGS_STORAGE_KEY = 'ai_design_studio_openai_settings_v1';

export const DEFAULT_CLIENT_SETTINGS: OpenAIConfigSettings = {
  apiKey: '',
  strategistModel: 'gpt-6.2-astra',
  composerModel: 'gpt-6.2-sol',
  visionModel: 'gpt-6.2-sol',
  imageModel: 'gpt-image-2.6-flare',
  embeddingModel: 'text-embedding-3-small',
};

export function loadClientSettings(): OpenAIConfigSettings {
  if (typeof window === 'undefined') return DEFAULT_CLIENT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_CLIENT_SETTINGS;
    return {
      ...DEFAULT_CLIENT_SETTINGS,
      ...JSON.parse(raw),
    };
  } catch {
    return DEFAULT_CLIENT_SETTINGS;
  }
}

export function saveClientSettings(settings: OpenAIConfigSettings): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export function buildOpenAIHeaders(settings: OpenAIConfigSettings): Record<string, string> {
  const headers: Record<string, string> = {
    'x-openai-strategist-model': settings.strategistModel,
    'x-openai-composer-model': settings.composerModel,
    'x-openai-vision-model': settings.visionModel,
    'x-openai-image-model': settings.imageModel,
    'x-openai-embedding-model': settings.embeddingModel,
  };
  if (settings.apiKey.trim()) {
    headers['x-openai-api-key'] = settings.apiKey.trim();
  }
  return headers;
}

export async function uploadStudioFile(
  file: File,
  folder: 'fonts' | 'references' | 'generated' | 'uploads' | 'logos'
): Promise<{ url: string; filename: string }> {
  const form = new FormData();
  form.append('file', file);
  form.append('folder', folder);

  const res = await fetch('/api/upload', {
    method: 'POST',
    body: form,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'File upload failed');
  }
  return data;
}
