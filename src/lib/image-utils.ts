import fs from 'node:fs/promises';
import path from 'node:path';
import type { DesignSlide, SocialFormatSpec } from './types';

const RASTER_DATA_URL_PREFIXES = [
  'data:image/png;base64,',
  'data:image/jpeg;base64,',
  'data:image/jpg;base64,',
  'data:image/webp;base64,',
  'data:image/gif;base64,',
];

export function isSupportedOpenAIRasterDataUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return RASTER_DATA_URL_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

/**
 * Converts a local `/uploads/...` path, remote HTTPS image URL, or raster base64 data URL
 * into an image URL accepted by OpenAI Vision (`input_image`).
 * Returns `null` for SVG data URLs (which OpenAI Vision rejects).
 */
export async function toOpenAIVisionImageUrl(urlOrDataUrl: string | null | undefined): Promise<string | null> {
  if (!urlOrDataUrl) return null;
  const trimmed = urlOrDataUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('data:image/svg')) {
    return null;
  }

  if (isSupportedOpenAIRasterDataUrl(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    if (trimmed.includes('localhost') || trimmed.includes('127.0.0.1')) {
      try {
        const parsed = new URL(trimmed);
        return localPublicPathToDataUrl(parsed.pathname);
      } catch {
        return null;
      }
    }
    return trimmed;
  }

  if (trimmed.startsWith('/')) {
    return localPublicPathToDataUrl(trimmed);
  }

  return null;
}

async function localPublicPathToDataUrl(publicPathname: string): Promise<string | null> {
  try {
    const safeRel = publicPathname.replace(/^\/+/, '');
    const fullPath = path.join(process.cwd(), 'public', safeRel);
    const ext = path.extname(fullPath).toLowerCase();
    const mimeMap: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
    };
    const mime = mimeMap[ext];
    if (!mime) return null;
    const buf = await fs.readFile(fullPath);
    return `data:${mime};base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}

/**
 * Clamps and sanitizes AI-emitted slide layers so nothing overflows off-canvas
 * and missing strings/numbers never break Canvas rendering.
 */
export function sanitizeSlideForFormat(slide: DesignSlide, spec: SocialFormatSpec): DesignSlide {
  const { width, height } = spec;
  const minMargin = Math.min(spec.safeZone.left, 48);

  return {
    ...slide,
    backgroundColor: slide.backgroundColor || '#111827',
    backgroundGradientEnd: slide.backgroundGradientEnd || slide.backgroundColor || '#111827',
    backgroundImageUrl: slide.backgroundImageUrl || '',
    layers: (slide.layers || []).map((layer, idx) => {
      const isFullBleed = layer.type === 'scrim' || (layer.width >= width * 0.92 && layer.x <= 40);
      const clampedW = isFullBleed
        ? Math.min(width, Math.max(200, layer.width))
        : Math.min(width - minMargin * 2, Math.max(80, Math.round(layer.width)));
      const clampedH = Math.min(height, Math.max(36, Math.round(layer.height)));
      const clampedX = isFullBleed
        ? Math.max(0, Math.min(width - clampedW, Math.round(layer.x)))
        : Math.max(minMargin, Math.min(width - clampedW - minMargin, Math.round(layer.x)));
      const clampedY = isFullBleed
        ? Math.max(0, Math.min(height - 40, Math.round(layer.y)))
        : Math.max(40, Math.min(height - 60, Math.round(layer.y)));

      return {
        ...layer,
        id: layer.id || `layer_${idx + 1}`,
        name: layer.name || `Layer ${idx + 1}`,
        x: clampedX,
        y: clampedY,
        width: clampedW,
        height: clampedH,
        zIndex: Number.isFinite(layer.zIndex) ? layer.zIndex : idx + 1,
        opacity: Math.max(0.05, Math.min(1, Number.isFinite(layer.opacity) ? layer.opacity : 1)),
        rotation: Number.isFinite(layer.rotation) ? layer.rotation : 0,
        fontSize: Math.max(16, Math.min(220, Math.round(layer.fontSize || 36))),
        fontWeight: layer.fontWeight || 600,
        lineHeight: Math.max(0.85, Math.min(2.0, layer.lineHeight || 1.15)),
        letterSpacing: Math.max(-0.08, Math.min(0.3, layer.letterSpacing || 0)),
      };
    }),
  };
}
