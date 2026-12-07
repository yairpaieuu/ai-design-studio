import type { DesignSlide, SocialFormatSpec } from './types';

/**
 * Pure isomorphic slide coordinate sanitizer safe for both Browser Client Components and Server Route Handlers.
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
