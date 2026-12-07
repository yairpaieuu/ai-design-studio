'use client';

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BrainCircuit,
  CheckCircle2,
  Loader2,
  Sliders,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import type {
  CanvasLayer,
  CritiqueReport,
  DesignSlide,
  FontTrainingItem,
} from '@/lib/types';

interface LayerInspectorProps {
  slide: DesignSlide;
  onUpdateSlide: (next: DesignSlide) => void;
  selectedLayerId: string | null;
  onSelectLayer: (id: string | null) => void;
  fonts: FontTrainingItem[];
  critique: CritiqueReport | null;
  critiqueBusy: boolean;
  onRunCritique: () => Promise<void>;
  onApplyCritiquePatch: (patched: DesignSlide) => void;
  onTeachAiEdits: (designerNote: string) => Promise<void>;
  teachBusy: boolean;
}

export function LayerInspector({
  slide,
  onUpdateSlide,
  selectedLayerId,
  onSelectLayer,
  fonts,
  critique,
  critiqueBusy,
  onRunCritique,
  onApplyCritiquePatch,
  onTeachAiEdits,
  teachBusy,
}: LayerInspectorProps) {
  const [rightTab, setRightTab] = useState<'inspector' | 'critic'>('inspector');
  const [designerNote, setDesignerNote] = useState('');

  const selectedLayer = slide.layers.find((l) => l.id === selectedLayerId) || null;
  const activeFontRecord = selectedLayer
    ? fonts.find((f) => f.family === selectedLayer.fontFamily)
    : null;

  function patchSelectedLayer(patch: Partial<CanvasLayer>) {
    if (!selectedLayer) return;
    onUpdateSlide({
      ...slide,
      layers: slide.layers.map((l) => (l.id === selectedLayer.id ? { ...l, ...patch } : l)),
    });
  }

  function handleDeleteLayer(id: string) {
    onUpdateSlide({
      ...slide,
      layers: slide.layers.filter((l) => l.id !== id),
    });
    if (selectedLayerId === id) onSelectLayer(null);
  }

  function shiftZIndex(id: string, delta: number) {
    onUpdateSlide({
      ...slide,
      layers: slide.layers.map((l) =>
        l.id === id ? { ...l, zIndex: Math.max(1, l.zIndex + delta) } : l
      ),
    });
  }

  function applyTrainedFontMetrics(font: FontTrainingItem) {
    if (!selectedLayer) return;
    const isDisplay = selectedLayer.fontSize >= 56;
    patchSelectedLayer({
      fontFamily: font.family,
      lineHeight: isDisplay
        ? font.profile.idealHeadlineLineHeight
        : font.profile.idealBodyLineHeight,
      letterSpacing: isDisplay ? font.profile.idealHeadlineTrackingEm : 0,
      textTransform:
        font.profile.uppercaseSuitability === 'avoid' && isDisplay
          ? 'none'
          : selectedLayer.textTransform,
    });
  }

  return (
    <div className="flex h-full flex-col border-l border-zinc-800 bg-zinc-950/90">
      {/* Right Panel Mode Switch */}
      <div className="grid grid-cols-2 gap-1.5 border-b border-zinc-800 p-3">
        <button
          onClick={() => setRightTab('inspector')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
            rightTab === 'inspector'
              ? 'bg-zinc-800 text-white'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Sliders className="h-3.5 w-3.5 text-amber-400" />
          Layers & Fonts
        </button>
        <button
          onClick={() => setRightTab('critic')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
            rightTab === 'critic'
              ? 'bg-amber-500 text-zinc-950'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Wand2 className="h-3.5 w-3.5" />
          Vision Critic
          {critique && (
            <span className="rounded-full bg-black/25 px-1.5 py-0.5 text-[10px]">
              {critique.overallScore.toFixed(1)}
            </span>
          )}
        </button>
      </div>

      {/* ==========================================
          TAB A: LAYER & TYPOGRAPHY INSPECTOR
          ========================================== */}
      {rightTab === 'inspector' && (
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {/* Slide Background Section */}
          <div className="space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-900/50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Canvas Background
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-300">
                <span>Primary</span>
                <input
                  type="color"
                  value={slide.backgroundColor.startsWith('#') ? slide.backgroundColor : '#111827'}
                  onChange={(e) =>
                    onUpdateSlide({ ...slide, backgroundColor: e.target.value })
                  }
                  className="h-5 w-7 cursor-pointer border-0 bg-transparent"
                />
              </label>
              <label className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-300">
                <span>Gradient</span>
                <input
                  type="color"
                  value={
                    slide.backgroundGradientEnd?.startsWith('#')
                      ? slide.backgroundGradientEnd
                      : slide.backgroundColor.startsWith('#')
                        ? slide.backgroundColor
                        : '#111827'
                  }
                  onChange={(e) =>
                    onUpdateSlide({ ...slide, backgroundGradientEnd: e.target.value })
                  }
                  className="h-5 w-7 cursor-pointer border-0 bg-transparent"
                />
              </label>
            </div>
            {slide.backgroundImageUrl && (
              <div className="flex items-center justify-between rounded-lg bg-zinc-950 px-2.5 py-1.5 text-[11px] text-zinc-400">
                <span className="truncate">AI Hero Photo Active</span>
                <button
                  onClick={() => onUpdateSlide({ ...slide, backgroundImageUrl: '' })}
                  className="text-rose-400 hover:underline"
                >
                  Clear Photo
                </button>
              </div>
            )}
          </div>

          {/* Layer Stack */}
          <div className="space-y-1.5 rounded-xl border border-zinc-800 bg-zinc-900/50 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Editable Layers ({slide.layers.length})
            </div>
            <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
              {[...slide.layers]
                .sort((a, b) => b.zIndex - a.zIndex)
                .map((layer) => (
                  <div
                    key={layer.id}
                    onClick={() => onSelectLayer(layer.id)}
                    className={`flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
                      layer.id === selectedLayerId
                        ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-500/40'
                        : 'bg-zinc-950/60 text-zinc-300 hover:bg-zinc-900'
                    }`}
                  >
                    <span className="truncate font-medium">
                      <span className="mr-1.5 text-[10px] uppercase text-zinc-500">
                        [{layer.type}]
                      </span>
                      {layer.name}
                    </span>
                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => shiftZIndex(layer.id, 1)}
                        className="rounded p-0.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                        title="Bring forward"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => shiftZIndex(layer.id, -1)}
                        className="rounded p-0.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                        title="Send backward"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => handleDeleteLayer(layer.id)}
                        className="rounded p-0.5 text-zinc-500 hover:text-rose-400"
                        title="Delete layer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Selected Layer Properties */}
          {selectedLayer ? (
            <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">{selectedLayer.name}</span>
                <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] uppercase text-amber-300">
                  {selectedLayer.type}
                </span>
              </div>

              {(selectedLayer.type === 'text' || selectedLayer.type === 'badge') && (
                <>
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-400">Copy Text</label>
                    <textarea
                      rows={3}
                      value={selectedLayer.text}
                      onChange={(e) => patchSelectedLayer({ text: e.target.value })}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-400">
                      Trained Font Family
                    </label>
                    <select
                      value={selectedLayer.fontFamily}
                      onChange={(e) => {
                        const found = fonts.find((f) => f.family === e.target.value);
                        if (found) {
                          applyTrainedFontMetrics(found);
                        } else {
                          patchSelectedLayer({ fontFamily: e.target.value });
                        }
                      }}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white"
                    >
                      {fonts.map((f) => (
                        <option key={f.id} value={f.family}>
                          {f.family} ({f.profile.classification})
                        </option>
                      ))}
                    </select>
                    {activeFontRecord && (
                      <p className="mt-1 text-[10px] text-emerald-400/90">
                        Rule: {activeFontRecord.profile.pairingRule}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[11px] text-zinc-400">Size (px)</label>
                      <input
                        type="number"
                        value={selectedLayer.fontSize}
                        onChange={(e) =>
                          patchSelectedLayer({ fontSize: Number(e.target.value) || 24 })
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-zinc-400">Weight</label>
                      <select
                        value={selectedLayer.fontWeight}
                        onChange={(e) =>
                          patchSelectedLayer({ fontWeight: Number(e.target.value) })
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                      >
                        {[400, 500, 600, 700, 800].map((w) => (
                          <option key={w} value={w}>
                            {w}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[11px] text-zinc-400">Line Height</label>
                      <input
                        type="number"
                        step="0.02"
                        value={selectedLayer.lineHeight}
                        onChange={(e) =>
                          patchSelectedLayer({ lineHeight: Number(e.target.value) || 1.1 })
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-zinc-400">
                        Tracking (em)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={selectedLayer.letterSpacing}
                        onChange={(e) =>
                          patchSelectedLayer({ letterSpacing: Number(e.target.value) || 0 })
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="mb-1 block text-[11px] text-zinc-400">Align</label>
                      <select
                        value={selectedLayer.textAlign}
                        onChange={(e) =>
                          patchSelectedLayer({
                            textAlign: e.target.value as CanvasLayer['textAlign'],
                          })
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-white"
                      >
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-zinc-400">Case</label>
                      <select
                        value={selectedLayer.textTransform}
                        onChange={(e) =>
                          patchSelectedLayer({
                            textTransform: e.target.value as CanvasLayer['textTransform'],
                          })
                        }
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-white"
                      >
                        <option value="none">Normal</option>
                        <option value="uppercase">UPPER</option>
                        <option value="lowercase">lower</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-zinc-400">Text Color</label>
                      <input
                        type="color"
                        value={selectedLayer.color.startsWith('#') ? selectedLayer.color : '#FFFFFF'}
                        onChange={(e) => patchSelectedLayer({ color: e.target.value })}
                        className="h-8 w-full cursor-pointer rounded-lg border border-zinc-800 bg-zinc-950 p-1"
                      />
                    </div>
                  </div>
                </>
              )}

              {(selectedLayer.type === 'badge' ||
                selectedLayer.type === 'shape' ||
                selectedLayer.type === 'scrim') && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-400">Surface Fill</label>
                    <input
                      type="color"
                      value={selectedLayer.fill.startsWith('#') ? selectedLayer.fill : '#18181B'}
                      onChange={(e) => patchSelectedLayer({ fill: e.target.value })}
                      className="h-8 w-full cursor-pointer rounded-lg border border-zinc-800 bg-zinc-950 p-1"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-400">Radius (px)</label>
                    <input
                      type="number"
                      value={selectedLayer.borderRadius}
                      onChange={(e) =>
                        patchSelectedLayer({ borderRadius: Number(e.target.value) || 0 })
                      }
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {(['x', 'y', 'width', 'height'] as const).map((coord) => (
                  <div key={coord}>
                    <label className="block text-[10px] uppercase text-zinc-500">{coord}</label>
                    <input
                      type="number"
                      value={Math.round(selectedLayer[coord])}
                      onChange={(e) =>
                        patchSelectedLayer({ [coord]: Number(e.target.value) || 0 })
                      }
                      className="w-full rounded border border-zinc-800 bg-zinc-950 px-1.5 py-1 text-[11px] text-zinc-200"
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-zinc-800 p-4 text-center text-xs text-zinc-500">
              Click any headline, pill badge, or visual card on the canvas to fine-tune its trained typography & grid placement.
            </div>
          )}

          {/* Continuous Preference Learning Flywheel Card */}
          <div className="space-y-2.5 rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <BrainCircuit className="h-4 w-4" />
              Teach AI From Your Canvas Edits
            </div>
            <input
              value={designerNote}
              onChange={(e) => setDesignerNote(e.target.value)}
              placeholder="Optional note: e.g., Keep CTA larger & left-aligned"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
            />
            <button
              onClick={async () => {
                await onTeachAiEdits(designerNote);
                setDesignerNote('');
              }}
              disabled={teachBusy}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500/20 py-2 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-500/40 hover:bg-emerald-500/30 disabled:opacity-50"
            >
              {teachBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Save & Train Preference Memory
            </button>
          </div>
        </div>
      )}

      {/* ==========================================
          TAB B: SENIOR VISION DESIGN CRITIC
          ========================================== */}
      {rightTab === 'critic' && (
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
            <div className="text-xs font-semibold text-white">
              Senior Creative Director Vision Loop
            </div>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Snapshots the live <code className="text-amber-300">1080px</code> rendered PNG directly from your browser canvas and sends it to OpenAI Vision to inspect legibility, WCAG contrast, font harmony, and platform UI safe zones.
            </p>
            <button
              onClick={onRunCritique}
              disabled={critiqueBusy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
            >
              {critiqueBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Inspecting Rendered Pixels...
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" />
                  Inspect Design with OpenAI Vision
                </>
              )}
            </button>
          </div>

          {critique && (
            <div className="space-y-3.5">
              {/* Overall Score Badge */}
              <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900 p-3.5">
                <div>
                  <div className="text-[11px] text-zinc-400">Creative Director Score</div>
                  <div className="text-2xl font-extrabold text-white">
                    {critique.overallScore.toFixed(1)}{' '}
                    <span className="text-xs font-normal text-zinc-500">/ 10</span>
                  </div>
                </div>
                {critique.patchedSlide && (
                  <button
                    onClick={() => onApplyCritiquePatch(critique.patchedSlide!)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Apply Auto-Fix
                  </button>
                )}
              </div>

              {/* 5-Axis Rubric */}
              <div className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-900/50 p-3.5 text-xs">
                {[
                  ['Typography Harmony', critique.scores.typographyHarmony],
                  ['Contrast & Legibility', critique.scores.contrastLegibility],
                  ['Visual Hierarchy', critique.scores.visualHierarchy],
                  ['Grid & Safe Zones', critique.scores.gridAndSafeZones],
                  ['Scroll-Stopping Impact', critique.scores.scrollStoppingImpact],
                ].map(([label, score]) => (
                  <div key={String(label)} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-zinc-300">{label}</span>
                      <span className="font-mono font-semibold text-amber-300">
                        {Number(score).toFixed(1)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{ width: `${Math.min(100, Number(score) * 10)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Art Director Note */}
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-100 leading-relaxed">
                {critique.artDirectorNote}
              </div>

              {/* Issues Found */}
              {critique.issues.length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-zinc-800 bg-zinc-900/50 p-3.5">
                  <div className="text-[11px] font-semibold uppercase text-rose-300">
                    Refinements Needed ({critique.issues.length})
                  </div>
                  <ul className="list-disc space-y-1 pl-4 text-xs text-zinc-300">
                    {critique.issues.map((iss, i) => (
                      <li key={i}>{iss}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Strengths */}
              {critique.strengths.length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-zinc-800 bg-zinc-900/50 p-3.5">
                  <div className="text-[11px] font-semibold uppercase text-emerald-300">
                    What Works Well
                  </div>
                  <ul className="list-disc space-y-1 pl-4 text-xs text-zinc-300">
                    {critique.strengths.map((st, i) => (
                      <li key={i}>{st}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
