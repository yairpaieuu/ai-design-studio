'use client';

import React, { useState } from 'react';
import {
  Brain,
  ImagePlus,
  Layers,
  Loader2,
  Palette,
  Sparkles,
  Upload,
  Wand2,
} from 'lucide-react';
import { uploadStudioFile } from '@/lib/client-api';
import {
  type CreativeConceptPitch,
  SOCIAL_FORMATS,
  type SocialFormatId,
} from '@/lib/types';

export interface RetrievalContextSummary {
  usedKnowledge: Array<{ id: string; title: string; category: string }>;
  usedReferences: Array<{ id: string; title: string; archetype: string }>;
  usedFonts: Array<{ id: string; family: string; classification: string }>;
  usedIdeas: Array<{ id: string; title: string; archetype: string }>;
  usedPreferences: string[];
}

interface CreativePipelinePanelProps {
  brandName: string;
  onChangeBrandName: (v: string) => void;
  brief: string;
  onChangeBrief: (v: string) => void;
  targetAudience: string;
  onChangeAudience: (v: string) => void;
  tone: string;
  onChangeTone: (v: string) => void;
  formatId: SocialFormatId;
  onChangeFormat: (v: SocialFormatId) => void;
  slideCount: number;
  onChangeSlideCount: (n: number) => void;
  uploadedProductUrl: string;
  onChangeUploadedProductUrl: (url: string) => void;
  concepts: CreativeConceptPitch[];
  strategistNote: string;
  retrievalContext: RetrievalContextSummary | null;
  ideateBusy: boolean;
  composeBusyId: string | null;
  onRunIdeate: () => Promise<void>;
  onComposeConcept: (concept: CreativeConceptPitch, withAiHeroImage: boolean) => Promise<void>;
}

export function CreativePipelinePanel({
  brandName,
  onChangeBrandName,
  brief,
  onChangeBrief,
  targetAudience,
  onChangeAudience,
  tone,
  onChangeTone,
  formatId,
  onChangeFormat,
  slideCount,
  onChangeSlideCount,
  uploadedProductUrl,
  onChangeUploadedProductUrl,
  concepts,
  strategistNote,
  retrievalContext,
  ideateBusy,
  composeBusyId,
  onRunIdeate,
  onComposeConcept,
}: CreativePipelinePanelProps) {
  const [uploadingAsset, setUploadingAsset] = useState(false);

  async function handleUploadBrandAsset(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAsset(true);
    try {
      const res = await uploadStudioFile(file, 'uploads');
      onChangeUploadedProductUrl(res.url);
    } finally {
      setUploadingAsset(false);
    }
  }

  return (
    <div className="flex h-full flex-col border-r border-zinc-800 bg-zinc-950/90">
      <div className="border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
          <Sparkles className="h-3.5 w-3.5" />
          Human Creative Workflow
        </div>
        <p className="mt-0.5 text-[11px] text-zinc-400">
          Brief → 3 Trained Concepts → Hero Visual → Editable Layers
        </p>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {/* Stage 1: Campaign Brief Form */}
        <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-zinc-400">Brand Name</label>
              <input
                value={brandName}
                onChange={(e) => onChangeBrandName(e.target.value)}
                placeholder="Kanso Botanicals"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-zinc-400">Tone / Vibe</label>
              <input
                value={tone}
                onChange={(e) => onChangeTone(e.target.value)}
                placeholder="Warm, editorial, bold"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="mb-1 block text-[11px] text-zinc-400">Social Format</label>
              <select
                value={formatId}
                onChange={(e) => {
                  const next = e.target.value as SocialFormatId;
                  onChangeFormat(next);
                  if (SOCIAL_FORMATS[next].isMultiSlideDefault && slideCount === 1) {
                    onChangeSlideCount(4);
                  }
                }}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
              >
                {Object.values(SOCIAL_FORMATS).map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-zinc-400">Slides</label>
              <select
                value={slideCount}
                onChange={(e) => onChangeSlideCount(Number(e.target.value))}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'Slide' : 'Slides'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">Target Audience</label>
            <input
              value={targetAudience}
              onChange={(e) => onChangeAudience(e.target.value)}
              placeholder="Founders, designers, creative teams"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">
              Campaign Brief & Key Message
            </label>
            <textarea
              rows={3}
              value={brief}
              onChange={(e) => onChangeBrief(e.target.value)}
              placeholder="What are we promoting, announcing, or teaching?"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white"
            />
          </div>

          {/* Optional Product Cutout / Logo Upload */}
          <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2">
            <div className="truncate text-[11px] text-zinc-400">
              {uploadedProductUrl ? 'Product/Logo asset attached ✓' : 'Optional Product / Logo PNG'}
            </div>
            <div className="flex items-center gap-1.5">
              {uploadedProductUrl && (
                <button
                  type="button"
                  onClick={() => onChangeUploadedProductUrl('')}
                  className="text-[11px] text-rose-400 hover:underline"
                >
                  Clear
                </button>
              )}
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:bg-zinc-700">
                <Upload className="h-3 w-3" />
                {uploadingAsset ? '...' : 'Attach'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleUploadBrandAsset}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <button
            onClick={onRunIdeate}
            disabled={ideateBusy || !brief.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-semibold text-zinc-950 shadow-lg shadow-amber-500/15 hover:bg-amber-400 disabled:opacity-50"
          >
            {ideateBusy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Strategist Consulting Trained Memory...
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4" />
                1. Pitch 3 Creative Concepts
              </>
            )}
          </button>
        </div>

        {/* Retrieved 4-Pillar Training Memory Transparency Card */}
        {retrievalContext && (
          <div className="space-y-2 rounded-2xl border border-sky-500/25 bg-sky-950/15 p-3.5 text-[11px]">
            <div className="flex items-center gap-1.5 font-semibold text-sky-300">
              <Brain className="h-3.5 w-3.5" />
              Trained Memory Activated
            </div>
            <div className="flex flex-wrap gap-1">
              {retrievalContext.usedReferences.map((r) => (
                <span
                  key={r.id}
                  className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-200"
                >
                  Ref: {r.title}
                </span>
              ))}
              {retrievalContext.usedFonts.slice(0, 3).map((f) => (
                <span
                  key={f.id}
                  className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[10px] text-purple-200"
                >
                  Font: {f.family}
                </span>
              ))}
              {retrievalContext.usedIdeas.map((i) => (
                <span
                  key={i.id}
                  className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-200"
                >
                  Hook: {i.title}
                </span>
              ))}
            </div>
          </div>
        )}

        {strategistNote && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 px-3 py-2.5 text-[11px] text-zinc-400">
            {strategistNote}
          </div>
        )}

        {/* Stage 2 & 3: Pitched Creative Directions */}
        {concepts.length > 0 && (
          <div className="space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              2. Choose Art Direction to Compose
            </div>
            {concepts.map((concept) => {
              const isThisComposing = composeBusyId === concept.id;
              return (
                <div
                  key={concept.id}
                  className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5 transition hover:border-amber-500/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-mono text-amber-300">
                        {concept.archetypeUsed}
                      </span>
                      <h3 className="mt-1 text-xs font-bold text-white">
                        {concept.conceptName}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1">
                      {[
                        concept.palette.backgroundHex,
                        concept.palette.primaryTextHex,
                        concept.palette.accentHex,
                      ].map((hex, i) => (
                        <span
                          key={i}
                          className="h-3.5 w-3.5 rounded-full border border-white/20"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Copy & Font Pairing Preview */}
                  <div className="rounded-xl bg-zinc-950/90 p-2.5 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                      {concept.eyebrowText}
                    </div>
                    <div
                      className="text-sm font-bold text-white leading-snug"
                      style={{ fontFamily: `"${concept.headlineFont}", sans-serif` }}
                    >
                      {concept.headlineText}
                    </div>
                    <div className="text-[11px] text-zinc-400">{concept.subheadlineText}</div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <Palette className="h-3 w-3 text-amber-400" />
                      {concept.headlineFont} + {concept.bodyFont}
                    </span>
                    <span>{concept.slideOutline.length} slide(s)</span>
                  </div>

                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    {concept.rationale}
                  </p>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={() => onComposeConcept(concept, false)}
                      disabled={Boolean(composeBusyId)}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 py-2 text-[11px] font-semibold text-white hover:bg-zinc-700 disabled:opacity-50"
                    >
                      {isThisComposing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Layers className="h-3.5 w-3.5 text-sky-400" />
                      )}
                      Editorial Layout
                    </button>

                    <button
                      onClick={() => onComposeConcept(concept, true)}
                      disabled={Boolean(composeBusyId)}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-500/20 py-2 text-[11px] font-semibold text-amber-200 ring-1 ring-amber-500/40 hover:bg-amber-500/30 disabled:opacity-50"
                      title="Generates GPT-Image negative-space hero photo first, then composes editable layers"
                    >
                      {isThisComposing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="h-3.5 w-3.5 text-amber-400" />
                      )}
                      + GPT-Image Hero
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
