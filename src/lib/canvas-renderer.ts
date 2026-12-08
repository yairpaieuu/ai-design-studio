import type {
  CanvasLayer,
  DesignSlide,
  FontTrainingItem,
  SocialFormatSpec,
} from './types';

const loadedFontKeys = new Set<string>();
const imageElementCache = new Map<string, HTMLImageElement>();

export async function ensureStudioFontsLoaded(fonts: FontTrainingItem[]): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const promises: Promise<unknown>[] = [];

  for (const font of fonts) {
    const key = `${font.source}:${font.family}:${font.fontUrl || ''}`;
    if (loadedFontKeys.has(key)) continue;

    if (font.source === 'upload' && font.fontUrl) {
      try {
        const face = new FontFace(font.family, `url("${font.fontUrl}")`);
        const p = face
          .load()
          .then((loaded) => {
            document.fonts.add(loaded);
            loadedFontKeys.add(key);
          })
          .catch(() => {
            // ignore broken font binary
          });
        promises.push(p);
      } catch {
        // ignore
      }
    } else if (font.source === 'google') {
      const slug = font.family.trim().replace(/\s+/g, '+');
      const linkId = `gf-${slug.toLowerCase()}`;
      if (!document.getElementById(linkId)) {
        const link = document.createElement('link');
        link.id = linkId;
        link.rel = 'stylesheet';
        link.href = `https://fonts.googleapis.com/css2?family=${slug}:wght@400;500;600;700;800&display=swap`;
        document.head.appendChild(link);
      }
      loadedFontKeys.add(key);
    }
  }

  if (promises.length > 0) {
    await Promise.allSettled(promises);
  }
  try {
    await document.fonts.ready;
  } catch {
    // ignore
  }
}

export function loadCachedImage(url: string): Promise<HTMLImageElement | null> {
  if (!url || typeof window === 'undefined') return Promise.resolve(null);
  const cached = imageElementCache.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }

  return new Promise((resolve) => {
    const img = new Image();
    if (!url.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      imageElementCache.set(url, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export async function preloadSlideImages(slide: DesignSlide): Promise<void> {
  const urls: string[] = [];
  if (slide.backgroundImageUrl) urls.push(slide.backgroundImageUrl);
  for (const layer of slide.layers) {
    if (layer.type === 'image' && layer.imageUrl) {
      urls.push(layer.imageUrl);
    }
  }
  await Promise.all(urls.map((u) => loadCachedImage(u)));
}

/**
 * Renders a standardized high-resolution Font Specimen Sheet PNG on an offscreen browser <canvas>
 * so OpenAI Vision can inspect real glyph anatomy, x-height, stroke contrast, and tracking!
 */
export async function renderFontSpecimenDataUrl(
  family: string,
  weights: number[] = [400, 600, 700]
): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 760;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  try {
    await document.fonts.load(`700 96px "${family}"`);
    await document.fonts.load(`400 32px "${family}"`);
  } catch {
    // continue with best available fallback
  }

  // Warm paper editorial specimen background
  ctx.fillStyle = '#F7F4EE';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle top accent bar
  ctx.fillStyle = '#18181B';
  ctx.fillRect(56, 48, 1088, 3);

  ctx.fillStyle = '#71717A';
  ctx.font = '600 18px monospace';
  ctx.fillText(`AI DESIGN STUDIO • TYPEFACE SPECIMEN SHEET • ${family.toUpperCase()}`, 56, 86);

  // Giant Glyph Anatomy
  ctx.fillStyle = '#18181B';
  ctx.font = `700 132px "${family}", Georgia, sans-serif`;
  ctx.fillText('Aa Bb Gg Rr Qq', 56, 232);

  // Display Headline Lockup
  ctx.font = `700 66px "${family}", sans-serif`;
  setCanvasLetterSpacing(ctx, -0.02);
  ctx.fillText('Design that stops the scroll.', 56, 338);
  setCanvasLetterSpacing(ctx, 0);

  // Uppercase pill test
  drawRoundedRectPath(ctx, 56, 380, 410, 54, 27);
  ctx.fillStyle = '#18181B';
  ctx.fill();
  ctx.fillStyle = '#F7F4EE';
  ctx.font = `700 21px "${family}", sans-serif`;
  setCanvasLetterSpacing(ctx, 0.09);
  ctx.fillText('UPPERCASE TRACKING • 2026', 84, 414);
  setCanvasLetterSpacing(ctx, 0);

  // Numerals & Symbols
  ctx.fillStyle = '#27272A';
  ctx.font = `600 46px "${family}", sans-serif`;
  ctx.fillText('0123456789   3.8×   $49   98%   &   →', 56, 502);

  // Body paragraph readability test
  ctx.fillStyle = '#3F3F46';
  ctx.font = `400 27px "${family}", sans-serif`;
  ctx.fillText(
    'The quick brown fox jumps over a calm editorial grid with balanced x-height & contrast.',
    56,
    568
  );

  // Weight progression strip
  const sampleWeights = weights.length > 0 ? weights.slice(0, 4) : [400, 600, 700];
  sampleWeights.forEach((w, idx) => {
    const x = 56 + idx * 275;
    ctx.fillStyle = '#71717A';
    ctx.font = '600 16px monospace';
    ctx.fillText(`WEIGHT ${w}`, x, 642);
    ctx.fillStyle = '#18181B';
    ctx.font = `${w} 40px "${family}", sans-serif`;
    ctx.fillText('Craft & Clarity', x, 692);
  });

  return canvas.toDataURL('image/png');
}

function setCanvasLetterSpacing(ctx: CanvasRenderingContext2D, em: number) {
  const c = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if ('letterSpacing' in c) {
    c.letterSpacing = `${em}em`;
  }
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, Math.min(w, h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawImageFitted(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  fit: 'cover' | 'contain'
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);

  if (fit === 'contain') {
    let drawW = w;
    let drawH = h;
    if (imgRatio > boxRatio) {
      drawH = w / imgRatio;
    } else {
      drawW = h * imgRatio;
    }
    const dx = x + (w - drawW) / 2;
    const dy = y + (h - drawH) / 2;
    ctx.drawImage(img, dx, dy, drawW, drawH);
    return;
  }

  // cover
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function hasMyanmarScript(text: string): boolean {
  return /[\u1000-\u109F\uAA60-\uAA7F\uA9E0-\uA9FF]/.test(text);
}

function buildCanvasFontString(
  fontWeight: number,
  fontSize: number,
  fontFamily: string,
  text: string
): string {
  if (hasMyanmarScript(text)) {
    const isSerif = /serif|playfair|dm serif/i.test(fontFamily);
    const myanmarFallback = isSerif
      ? '"Noto Serif Myanmar", "Noto Sans Myanmar"'
      : '"Noto Sans Myanmar", "Noto Serif Myanmar"';
    return `${fontWeight} ${fontSize}px "${fontFamily}", ${myanmarFallback}, sans-serif`;
  }
  return `${fontWeight} ${fontSize}px "${fontFamily}", sans-serif`;
}

function applyTextTransform(text: string, transform: CanvasLayer['textTransform']): string {
  if (transform === 'uppercase') return text.toUpperCase();
  if (transform === 'lowercase') return text.toLowerCase();
  return text;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  maxWidth: number
): string[] {
  const paragraphs = rawText.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let currentLine = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${currentLine} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
      }
    }
    lines.push(currentLine);
  }
  return lines;
}

export interface RenderCanvasOptions {
  showSafeZones?: boolean;
  formatSpec?: SocialFormatSpec;
  selectedLayerId?: string | null;
  snapGuides?: { verticalCenter: boolean; horizontalCenter: boolean };
}

export function renderSlideOnContext(
  ctx: CanvasRenderingContext2D,
  slide: DesignSlide,
  width: number,
  height: number,
  options: RenderCanvasOptions = {}
) {
  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // 1. Base background color or gradient
  if (
    slide.backgroundGradientEnd &&
    slide.backgroundGradientEnd !== 'transparent' &&
    slide.backgroundGradientEnd !== slide.backgroundColor
  ) {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, slide.backgroundColor || '#111827');
    bgGrad.addColorStop(1, slide.backgroundGradientEnd);
    ctx.fillStyle = bgGrad;
  } else {
    ctx.fillStyle = slide.backgroundColor || '#111827';
  }
  ctx.fillRect(0, 0, width, height);

  // 2. Background Hero Image (if loaded in cache)
  if (slide.backgroundImageUrl) {
    const bgImg = imageElementCache.get(slide.backgroundImageUrl);
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      drawImageFitted(ctx, bgImg, 0, 0, width, height, 'cover');
    }
  }

  // 3. Sorted Scene-Graph Layers
  const sortedLayers = [...slide.layers].sort((a, b) => a.zIndex - b.zIndex);

  for (const layer of sortedLayers) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity ?? 1));

    if (layer.rotation) {
      const cx = layer.x + layer.width / 2;
      const cy = layer.y + layer.height / 2;
      ctx.translate(cx, cy);
      ctx.rotate((layer.rotation * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }

    // Apply shadow if configured
    if (layer.shadowColor && layer.shadowColor !== 'transparent' && layer.shadowBlur > 0) {
      ctx.shadowColor = layer.shadowColor;
      ctx.shadowBlur = layer.shadowBlur;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = layer.shadowOffsetY || 0;
    }

    if (layer.type === 'scrim' || layer.type === 'shape' || layer.type === 'badge') {
      let drawWidth = layer.width;
      if (layer.type === 'badge' && layer.text && !layer.text.includes('\n')) {
        const formatted = applyTextTransform(layer.text, layer.textTransform);
        ctx.save();
        ctx.font = `${layer.fontWeight || 600} ${layer.fontSize}px "${layer.fontFamily}", sans-serif`;
        setCanvasLetterSpacing(ctx, layer.letterSpacing || 0);
        const needed = Math.ceil(ctx.measureText(formatted).width + (layer.paddingX || 24) * 2 + 8);
        drawWidth = Math.min(width - layer.x - 40, Math.max(layer.width, needed));
        setCanvasLetterSpacing(ctx, 0);
        ctx.restore();
      }

      drawRoundedRectPath(
        ctx,
        layer.x,
        layer.y,
        drawWidth,
        layer.height,
        layer.type === 'scrim' ? 0 : layer.borderRadius
      );

      if (layer.fill && layer.fill !== 'transparent') {
        if (
          layer.gradientDirection !== 'none' &&
          layer.fillGradientEnd &&
          layer.fillGradientEnd !== 'transparent'
        ) {
          let grad: CanvasGradient;
          if (layer.gradientDirection === 'horizontal') {
            grad = ctx.createLinearGradient(layer.x, layer.y, layer.x + layer.width, layer.y);
          } else if (layer.gradientDirection === 'radial') {
            const cx = layer.x + layer.width / 2;
            const cy = layer.y + layer.height / 2;
            grad = ctx.createRadialGradient(
              cx,
              cy,
              Math.min(layer.width, layer.height) * 0.06,
              cx,
              cy,
              Math.max(layer.width, layer.height) * 0.55
            );
          } else {
            grad = ctx.createLinearGradient(layer.x, layer.y, layer.x, layer.y + layer.height);
          }
          grad.addColorStop(0, layer.fill);
          grad.addColorStop(1, layer.fillGradientEnd);
          ctx.fillStyle = grad;
        } else {
          ctx.fillStyle = layer.fill;
        }
        ctx.fill();
      }

      // Reset shadow before stroke/text inside badge
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      if (layer.strokeColor && layer.strokeColor !== 'transparent' && layer.strokeWidth > 0) {
        ctx.strokeStyle = layer.strokeColor;
        ctx.lineWidth = layer.strokeWidth;
        ctx.stroke();
      }
    }

    if (layer.type === 'image' && layer.imageUrl) {
      const img = imageElementCache.get(layer.imageUrl);
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.save();
        drawRoundedRectPath(ctx, layer.x, layer.y, layer.width, layer.height, layer.borderRadius);
        ctx.clip();
        drawImageFitted(
          ctx,
          img,
          layer.x,
          layer.y,
          layer.width,
          layer.height,
          layer.objectFit || 'contain'
        );
        ctx.restore();
      } else {
        drawRoundedRectPath(ctx, layer.x, layer.y, layer.width, layer.height, layer.borderRadius);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fill();
      }
    }

    if ((layer.type === 'text' || layer.type === 'badge') && layer.text) {
      const formatted = applyTextTransform(layer.text, layer.textTransform);
      const isBurmese = hasMyanmarScript(formatted);
      ctx.font = buildCanvasFontString(
        layer.fontWeight || 600,
        layer.fontSize,
        layer.fontFamily,
        formatted
      );
      // Never apply tight negative Latin tracking to Burmese script (breaks conjuncts/marks)
      setCanvasLetterSpacing(ctx, isBurmese ? 0 : layer.letterSpacing || 0);
      ctx.fillStyle = layer.color || '#FFFFFF';
      ctx.textBaseline = 'top';

      if (layer.type === 'badge') {
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        const padX = layer.paddingX || 24;
        const neededW = !formatted.includes('\n')
          ? Math.min(
              width - layer.x - 40,
              Math.max(layer.width, Math.ceil(ctx.measureText(formatted).width + padX * 2 + 8))
            )
          : layer.width;
        const innerW = Math.max(40, neededW - padX * 2);
        const lines = !formatted.includes('\n') ? [formatted] : wrapTextLines(ctx, formatted, innerW);
        const effectiveLH = isBurmese ? Math.max(1.25, layer.lineHeight || 1.25) : layer.lineHeight || 1.1;
        const linePx = layer.fontSize * effectiveLH;
        const totalTextH = lines.length * linePx;
        const startY = layer.y + (layer.height - totalTextH) / 2 + (linePx - layer.fontSize) * 0.35;

        lines.forEach((line, idx) => {
          let tx = layer.x + padX;
          if (layer.textAlign === 'center') {
            ctx.textAlign = 'center';
            tx = layer.x + neededW / 2;
          } else if (layer.textAlign === 'right') {
            ctx.textAlign = 'right';
            tx = layer.x + neededW - padX;
          } else {
            ctx.textAlign = 'left';
          }
          ctx.fillText(line, tx, startY + idx * linePx);
        });
      } else {
        const lines = wrapTextLines(ctx, formatted, Math.max(60, layer.width - 12));
        // Burmese upper/lower marks require generous line-height (>= 1.32) to prevent vertical clipping
        const effectiveLH = isBurmese ? Math.max(1.32, layer.lineHeight || 1.35) : layer.lineHeight || 1.12;
        const linePx = layer.fontSize * effectiveLH;

        lines.forEach((line, idx) => {
          let tx = layer.x;
          if (layer.textAlign === 'center') {
            ctx.textAlign = 'center';
            tx = layer.x + layer.width / 2;
          } else if (layer.textAlign === 'right') {
            ctx.textAlign = 'right';
            tx = layer.x + layer.width;
          } else {
            ctx.textAlign = 'left';
          }
          ctx.fillText(line, tx, layer.y + idx * linePx);
        });
      }
      setCanvasLetterSpacing(ctx, 0);
    }

    ctx.restore();
  }

  // 4. Optional Editor Safe-Zone Overlay (never drawn during clean export)
  if (options.showSafeZones && options.formatSpec) {
    const sz = options.formatSpec.safeZone;
    ctx.save();
    if (options.formatSpec.id === 'story_reels') {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.18)';
      ctx.fillRect(0, 0, width, sz.top);
      ctx.fillRect(0, height - sz.bottom, width, sz.bottom);
      ctx.fillRect(width - sz.right, 920, sz.right, height - sz.bottom - 920);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.font = '700 22px monospace';
      ctx.fillText('IG/TIKTOK HEADER DEAD ZONE (230px)', 40, 52);
      ctx.fillText('CAPTION & CTA OVERLAY DEAD ZONE (390px)', 40, height - sz.bottom + 46);
    }

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(
      sz.left,
      sz.top,
      width - sz.left - sz.right,
      height - sz.top - sz.bottom
    );
    ctx.restore();
  }

  // 5. Center Snap Guides while dragging
  if (options.snapGuides?.verticalCenter) {
    ctx.save();
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.stroke();
    ctx.restore();
  }
  if (options.snapGuides?.horizontalCenter) {
    ctx.save();
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Selected Layer Bounding Box & Resize Corner Handles
  if (options.selectedLayerId) {
    const sel = slide.layers.find((l) => l.id === options.selectedLayerId);
    if (sel) {
      ctx.save();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3;
      ctx.strokeRect(sel.x - 2, sel.y - 2, sel.width + 4, sel.height + 4);

      const handleSize = 18;
      const corners = [
        [sel.x + sel.width - handleSize / 2, sel.y + sel.height - handleSize / 2],
      ];
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 3;
      for (const [hx, hy] of corners) {
        ctx.fillRect(hx, hy, handleSize, handleSize);
        ctx.strokeRect(hx, hy, handleSize, handleSize);
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

export async function exportCleanSlidePngDataUrl(
  slide: DesignSlide,
  width: number,
  height: number,
  fonts: FontTrainingItem[]
): Promise<string> {
  await ensureStudioFontsLoaded(fonts);
  await preloadSlideImages(slide);
  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext('2d');
  if (!ctx) return '';
  renderSlideOnContext(ctx, slide, width, height, {
    showSafeZones: false,
    selectedLayerId: null,
  });
  return offscreen.toDataURL('image/png');
}
