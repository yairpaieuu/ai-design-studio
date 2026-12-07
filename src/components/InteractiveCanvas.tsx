'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Eye,
  EyeOff,
  ImagePlus,
  Layers,
  Plus,
  ShieldAlert,
  Square,
  Tag,
  Type,
} from 'lucide-react';
import {
  ensureStudioFontsLoaded,
  exportCleanSlidePngDataUrl,
  preloadSlideImages,
  renderSlideOnContext,
} from '@/lib/canvas-renderer';
import { uploadStudioFile } from '@/lib/client-api';
import {
  type CanvasLayer,
  type DesignSlide,
  type FontTrainingItem,
  SOCIAL_FORMATS,
  type SocialFormatId,
} from '@/lib/types';

interface InteractiveCanvasProps {
  slides: DesignSlide[];
  activeSlideIndex: number;
  onSelectSlide: (idx: number) => void;
  onUpdateSlides: (next: DesignSlide[]) => void;
  formatId: SocialFormatId;
  onChangeFormat: (nextFormat: SocialFormatId) => void;
  selectedLayerId: string | null;
  onSelectLayer: (id: string | null) => void;
  fonts: FontTrainingItem[];
  onStatusToast: (msg: string) => void;
}

type DragInteraction =
  | {
      mode: 'move';
      layerId: string;
      startCanvasX: number;
      startCanvasY: number;
      origX: number;
      origY: number;
    }
  | {
      mode: 'resize';
      layerId: string;
      startCanvasX: number;
      startCanvasY: number;
      origW: number;
      origH: number;
    };

export function InteractiveCanvas({
  slides,
  activeSlideIndex,
  onSelectSlide,
  onUpdateSlides,
  formatId,
  onChangeFormat,
  selectedLayerId,
  onSelectLayer,
  fonts,
  onStatusToast,
}: InteractiveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showSafeZones, setShowSafeZones] = useState(true);
  const [dragState, setDragState] = useState<DragInteraction | null>(null);
  const [snapGuides, setSnapGuides] = useState({
    verticalCenter: false,
    horizontalCenter: false,
  });
  const [renderTick, setRenderTick] = useState(0);

  const formatSpec = SOCIAL_FORMATS[formatId] || SOCIAL_FORMATS.instagram_portrait;
  const activeSlide = slides[activeSlideIndex] || slides[0];

  // Preload fonts & slide images whenever fonts or activeSlide changes
  useEffect(() => {
    let active = true;
    (async () => {
      await ensureStudioFontsLoaded(fonts);
      if (activeSlide) {
        await preloadSlideImages(activeSlide);
      }
      if (active) {
        setRenderTick((t) => t + 1);
      }
    })();
    return () => {
      active = false;
    };
  }, [fonts, activeSlide]);

  // Draw active slide onto canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activeSlide) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderSlideOnContext(ctx, activeSlide, formatSpec.width, formatSpec.height, {
      showSafeZones,
      formatSpec,
      selectedLayerId,
      snapGuides,
    });
  }, [activeSlide, formatSpec, showSafeZones, selectedLayerId, snapGuides, renderTick]);

  const toCanvasCoords = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const scaleX = formatSpec.width / Math.max(1, rect.width);
      const scaleY = formatSpec.height / Math.max(1, rect.height);
      return {
        x: (clientX - rect.left) * scaleX,
        y: (clientY - rect.top) * scaleY,
      };
    },
    [formatSpec.width, formatSpec.height]
  );

  function updateActiveSlide(updater: (slide: DesignSlide) => DesignSlide) {
    const next = slides.map((s, idx) => (idx === activeSlideIndex ? updater(s) : s));
    onUpdateSlides(next);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!activeSlide) return;
    const pt = toCanvasCoords(e.clientX, e.clientY);

    // Check bottom-right resize handle on currently selected layer first
    if (selectedLayerId) {
      const sel = activeSlide.layers.find((l) => l.id === selectedLayerId);
      if (sel) {
        const hx = sel.x + sel.width;
        const hy = sel.y + sel.height;
        if (Math.abs(pt.x - hx) <= 26 && Math.abs(pt.y - hy) <= 26) {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragState({
            mode: 'resize',
            layerId: sel.id,
            startCanvasX: pt.x,
            startCanvasY: pt.y,
            origW: sel.width,
            origH: sel.height,
          });
          return;
        }
      }
    }

    // Hit-test layers from highest zIndex to lowest (skip full-canvas background scrim unless clicked directly with nothing above)
    const sortedTopDown = [...activeSlide.layers].sort((a, b) => b.zIndex - a.zIndex);
    const hit = sortedTopDown.find(
      (l) => pt.x >= l.x && pt.x <= l.x + l.width && pt.y >= l.y && pt.y <= l.y + l.height
    );

    if (hit) {
      onSelectLayer(hit.id);
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragState({
        mode: 'move',
        layerId: hit.id,
        startCanvasX: pt.x,
        startCanvasY: pt.y,
        origX: hit.x,
        origY: hit.y,
      });
    } else {
      onSelectLayer(null);
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!dragState || !activeSlide) return;
    const pt = toCanvasCoords(e.clientX, e.clientY);
    const dx = pt.x - dragState.startCanvasX;
    const dy = pt.y - dragState.startCanvasY;

    if (dragState.mode === 'move') {
      const target = activeSlide.layers.find((l) => l.id === dragState.layerId);
      if (!target) return;
      let nextX = Math.round(dragState.origX + dx);
      let nextY = Math.round(dragState.origY + dy);

      const centerX = nextX + target.width / 2;
      const centerY = nextY + target.height / 2;
      const snapV = Math.abs(centerX - formatSpec.width / 2) <= 14;
      const snapH = Math.abs(centerY - formatSpec.height / 2) <= 14;

      if (snapV) nextX = Math.round(formatSpec.width / 2 - target.width / 2);
      if (snapH) nextY = Math.round(formatSpec.height / 2 - target.height / 2);
      setSnapGuides({ verticalCenter: snapV, horizontalCenter: snapH });

      updateActiveSlide((slide) => ({
        ...slide,
        layers: slide.layers.map((l) =>
          l.id === dragState.layerId ? { ...l, x: nextX, y: nextY } : l
        ),
      }));
    } else if (dragState.mode === 'resize') {
      const nextW = Math.max(80, Math.round(dragState.origW + dx));
      const nextH = Math.max(40, Math.round(dragState.origH + dy));
      updateActiveSlide((slide) => ({
        ...slide,
        layers: slide.layers.map((l) =>
          l.id === dragState.layerId ? { ...l, width: nextW, height: nextH } : l
        ),
      }));
    }
  }

  function handlePointerUp() {
    setDragState(null);
    setSnapGuides({ verticalCenter: false, horizontalCenter: false });
  }

  function addQuickLayer(preset: 'headline' | 'badge' | 'card' | 'scrim') {
    if (!activeSlide) return;
    const maxZ = activeSlide.layers.reduce((m, l) => Math.max(m, l.zIndex), 1);
    const defaultFont = fonts[0]?.family || 'Playfair Display';
    const sansFont = fonts[1]?.family || 'Plus Jakarta Sans';
    const id = `layer_${Date.now()}`;

    let newLayer: CanvasLayer;
    if (preset === 'headline') {
      newLayer = {
        id,
        name: 'New Display Headline',
        type: 'text',
        x: formatSpec.safeZone.left,
        y: formatSpec.safeZone.top + 120,
        width: formatSpec.width - formatSpec.safeZone.left - formatSpec.safeZone.right,
        height: 200,
        zIndex: maxZ + 1,
        opacity: 1,
        rotation: 0,
        text: 'Bold editorial statement.',
        fontFamily: defaultFont,
        fontSize: 84,
        fontWeight: 700,
        lineHeight: 1.04,
        letterSpacing: -0.02,
        textAlign: 'left',
        textTransform: 'none',
        color: '#FFFFFF',
        fill: 'transparent',
        fillGradientEnd: 'transparent',
        gradientDirection: 'none',
        strokeColor: 'transparent',
        strokeWidth: 0,
        borderRadius: 0,
        paddingX: 0,
        paddingY: 0,
        shadowColor: 'transparent',
        shadowBlur: 0,
        shadowOffsetY: 0,
        imageUrl: '',
        objectFit: 'cover',
      };
    } else if (preset === 'badge') {
      newLayer = {
        id,
        name: 'Accent Pill Badge',
        type: 'badge',
        x: formatSpec.safeZone.left,
        y: formatSpec.safeZone.top + 20,
        width: 280,
        height: 58,
        zIndex: maxZ + 1,
        opacity: 1,
        rotation: 0,
        text: 'NEW FEATURE',
        fontFamily: sansFont,
        fontSize: 21,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacing: 0.08,
        textAlign: 'center',
        textTransform: 'uppercase',
        color: '#090D16',
        fill: '#FBBF24',
        fillGradientEnd: 'transparent',
        gradientDirection: 'none',
        strokeColor: 'transparent',
        strokeWidth: 0,
        borderRadius: 999,
        paddingX: 26,
        paddingY: 16,
        shadowColor: 'transparent',
        shadowBlur: 0,
        shadowOffsetY: 0,
        imageUrl: '',
        objectFit: 'cover',
      };
    } else if (preset === 'scrim') {
      newLayer = {
        id,
        name: 'Directional Readability Scrim',
        type: 'scrim',
        x: 0,
        y: 0,
        width: formatSpec.width,
        height: formatSpec.height,
        zIndex: 1,
        opacity: 0.85,
        rotation: 0,
        text: '',
        fontFamily: sansFont,
        fontSize: 24,
        fontWeight: 500,
        lineHeight: 1.2,
        letterSpacing: 0,
        textAlign: 'left',
        textTransform: 'none',
        color: '#FFFFFF',
        fill: 'rgba(9, 13, 22, 0.88)',
        fillGradientEnd: 'rgba(9, 13, 22, 0.05)',
        gradientDirection: 'vertical',
        strokeColor: 'transparent',
        strokeWidth: 0,
        borderRadius: 0,
        paddingX: 0,
        paddingY: 0,
        shadowColor: 'transparent',
        shadowBlur: 0,
        shadowOffsetY: 0,
        imageUrl: '',
        objectFit: 'cover',
      };
    } else {
      newLayer = {
        id,
        name: 'Editorial Surface Card',
        type: 'shape',
        x: formatSpec.safeZone.left,
        y: Math.round(formatSpec.height * 0.48),
        width: formatSpec.width - formatSpec.safeZone.left - formatSpec.safeZone.right,
        height: 360,
        zIndex: 2,
        opacity: 1,
        rotation: 0,
        text: '',
        fontFamily: sansFont,
        fontSize: 24,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacing: 0,
        textAlign: 'center',
        textTransform: 'none',
        color: '#FFFFFF',
        fill: '#18181B',
        fillGradientEnd: '#27272A',
        gradientDirection: 'vertical',
        strokeColor: 'rgba(255,255,255,0.12)',
        strokeWidth: 2,
        borderRadius: 32,
        paddingX: 0,
        paddingY: 0,
        shadowColor: 'rgba(0,0,0,0.22)',
        shadowBlur: 28,
        shadowOffsetY: 12,
        imageUrl: '',
        objectFit: 'cover',
      };
    }

    updateActiveSlide((slide) => ({
      ...slide,
      layers: [...slide.layers, newLayer],
    }));
    onSelectLayer(id);
  }

  async function handleAddImageLayer(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !activeSlide) return;
    try {
      const uploaded = await uploadStudioFile(file, 'uploads');
      const maxZ = activeSlide.layers.reduce((m, l) => Math.max(m, l.zIndex), 1);
      const id = `img_${Date.now()}`;
      const newLayer: CanvasLayer = {
        id,
        name: file.name.slice(0, 28),
        type: 'image',
        x: formatSpec.safeZone.left + 80,
        y: Math.round(formatSpec.height * 0.44),
        width: formatSpec.width - (formatSpec.safeZone.left + 80) * 2,
        height: 440,
        zIndex: maxZ + 1,
        opacity: 1,
        rotation: 0,
        text: '',
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 24,
        fontWeight: 500,
        lineHeight: 1.2,
        letterSpacing: 0,
        textAlign: 'center',
        textTransform: 'none',
        color: '#FFFFFF',
        fill: 'transparent',
        fillGradientEnd: 'transparent',
        gradientDirection: 'none',
        strokeColor: 'transparent',
        strokeWidth: 0,
        borderRadius: 24,
        paddingX: 0,
        paddingY: 0,
        shadowColor: 'rgba(0,0,0,0.2)',
        shadowBlur: 24,
        shadowOffsetY: 10,
        imageUrl: uploaded.url,
        objectFit: 'contain',
      };
      updateActiveSlide((slide) => ({
        ...slide,
        layers: [...slide.layers, newLayer],
      }));
      onSelectLayer(id);
      onStatusToast('Added uploaded image/logo layer to canvas.');
    } catch (err) {
      onStatusToast(err instanceof Error ? err.message : 'Image upload failed');
    }
  }

  async function handleExportPng(exportAll = false) {
    if (!activeSlide) return;
    const targets = exportAll ? slides : [activeSlide];
    for (let i = 0; i < targets.length; i++) {
      const url = await exportCleanSlidePngDataUrl(
        targets[i],
        formatSpec.width,
        formatSpec.height,
        fonts
      );
      const link = document.createElement('a');
      link.download = `social-design-${formatId}-slide-${targets[i].index + 1}.png`;
      link.href = url;
      link.click();
    }
    onStatusToast(
      exportAll
        ? `Exported all ${targets.length} high-res (${formatSpec.width}x${formatSpec.height}) PNG slides!`
        : `Exported clean ${formatSpec.width}x${formatSpec.height} PNG!`
    );
  }

  function handleDuplicateSlide() {
    if (!activeSlide) return;
    const copy: DesignSlide = {
      ...structuredClone(activeSlide),
      id: `slide_${Date.now()}`,
      index: slides.length,
      title: `Slide ${slides.length + 1}`,
    };
    onUpdateSlides([...slides, copy]);
    onSelectSlide(slides.length);
  }

  // Compute ideal visual preview sizing in the center workspace
  const maxDisplayHeight = formatId === 'story_reels' ? 650 : 590;
  const displayScale = maxDisplayHeight / formatSpec.height;
  const displayWidth = Math.round(formatSpec.width * displayScale);

  return (
    <div className="flex h-full flex-col items-center justify-between gap-3 px-4 py-3">
      {/* Top Canvas Action Bar */}
      <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/80 px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => addQuickLayer('headline')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-amber-500/50"
          >
            <Type className="h-3.5 w-3.5 text-amber-400" />+ Text
          </button>
          <button
            onClick={() => addQuickLayer('badge')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-amber-500/50"
          >
            <Tag className="h-3.5 w-3.5 text-emerald-400" />+ Pill Badge
          </button>
          <button
            onClick={() => addQuickLayer('card')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-amber-500/50"
          >
            <Square className="h-3.5 w-3.5 text-sky-400" />+ Card
          </button>
          <button
            onClick={() => addQuickLayer('scrim')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-amber-500/50"
            title="Add directional readability gradient scrim"
          >
            <Layers className="h-3.5 w-3.5 text-purple-400" />+ Scrim
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-amber-500/50">
            <ImagePlus className="h-3.5 w-3.5 text-pink-400" />+ Logo/Photo
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleAddImageLayer}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Smart Format Reflow Switcher */}
          <select
            value={formatId}
            onChange={(e) => onChangeFormat(e.target.value as SocialFormatId)}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 focus:border-amber-500 focus:outline-none"
            title="Smart Format Resize & Reflow"
          >
            {Object.values(SOCIAL_FORMATS).map((f) => (
              <option key={f.id} value={f.id}>
                {f.aspectRatio} • {f.width}×{f.height}
              </option>
            ))}
          </select>

          <button
            onClick={() => setShowSafeZones((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
              showSafeZones
                ? 'border-sky-500/50 bg-sky-500/15 text-sky-300'
                : 'border-zinc-800 bg-zinc-950 text-zinc-400'
            }`}
            title="Toggle social platform UI safe-zone guides"
          >
            {showSafeZones ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            Safe Zones
          </button>

          <button
            onClick={() => handleExportPng(false)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-[11px] font-semibold text-zinc-950 hover:bg-amber-400"
          >
            <Download className="h-3.5 w-3.5" />
            Export PNG
          </button>
          {slides.length > 1 && (
            <button
              onClick={() => handleExportPng(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/20"
            >
              All ({slides.length})
            </button>
          )}
        </div>
      </div>

      {/* Main Interactive Scaled HTML5 Canvas Stage */}
      <div className="flex flex-1 items-center justify-center overflow-auto py-1">
        <div
          className="relative overflow-hidden rounded-xl shadow-[0_24px_70px_rgba(0,0,0,0.65)] ring-1 ring-white/10"
          style={{
            width: `${displayWidth}px`,
            height: `${maxDisplayHeight}px`,
          }}
        >
          <canvas
            ref={canvasRef}
            width={formatSpec.width}
            height={formatSpec.height}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="h-full w-full cursor-move touch-none select-none"
          />
        </div>
      </div>

      {/* Bottom Slide Carousel Strip + Safe-Zone Hint */}
      <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-2">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => onSelectSlide(idx)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                idx === activeSlideIndex
                  ? 'bg-amber-500 text-zinc-950'
                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              Slide {idx + 1}
            </button>
          ))}
          <button
            onClick={handleDuplicateSlide}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-zinc-800"
            title="Duplicate current slide for carousel continuity"
          >
            <Copy className="h-3 w-3" />+ Slide
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
          <ShieldAlert className="h-3.5 w-3.5 text-sky-400" />
          <span>{formatSpec.safeZone.note}</span>
        </div>
      </div>
    </div>
  );
}
