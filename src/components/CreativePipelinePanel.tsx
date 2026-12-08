'use client';

import React, { useState } from 'react';
import {
  Brain,
  Check,
  ImagePlus,
  Layers,
  Loader2,
  Palette,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { uploadStudioFile } from '@/lib/client-api';
import type { CreativeConceptPitch, LogoAsset } from '@/lib/types';

export interface RetrievalContextSummary {
  usedKnowledge: Array<{ id: string; title: string; category: string }>;
  usedReferences: Array<{ id: string; title: string; archetype: string }>;
  usedFonts: Array<{ id: string; family: string; classification: string }>;
  usedIdeas: Array<{ id: string; title: string; archetype: string }>;
  usedPreferences: string[];
}

interface CreativePipelinePanelProps {
  logos: LogoAsset[];
  selectedLogoUrl: string;
  onSelectLogoUrl: (url: string) => void;
  onLogoSaved: (logo: LogoAsset) => Promise<void>;
  onDeleteLogo: (id: string) => Promise<void>;
  brandName: string;
  onChangeBrandName: (v: string) => void;
  headline: string;
  onChangeHeadline: (v: string) => void;
  content: string;
  onChangeContent: (v: string) => void;
  tone: string;
  onChangeTone: (v: string) => void;
  uploadedProductUrl: string;
  onChangeUploadedProductUrl: (url: string) => void;
  concepts: CreativeConceptPitch[];
  strategistNote: string;
  retrievalContext: RetrievalContextSummary | null;
  autoBusy: boolean;
  composeBusyId: string | null;
  onAutoGenerateBest: () => Promise<void>;
  onComposeConcept: (concept: CreativeConceptPitch, withAiHeroImage: boolean) => Promise<void>;
}

export function CreativePipelinePanel({
  logos,
  selectedLogoUrl,
  onSelectLogoUrl,
  onLogoSaved,
  onDeleteLogo,
  brandName,
  onChangeBrandName,
  headline,
  onChangeHeadline,
  content,
  onChangeContent,
  tone,
  onChangeTone,
  uploadedProductUrl,
  onChangeUploadedProductUrl,
  concepts,
  strategistNote,
  retrievalContext,
  autoBusy,
  composeBusyId,
  onAutoGenerateBest,
  onComposeConcept,
}: CreativePipelinePanelProps) {
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState(false);

  async function handleUploadLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const uploaded = await uploadStudioFile(file, 'logos');
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      const newLogo: LogoAsset = {
        id: `logo_${Date.now()}`,
        name: cleanName || 'Brand Logo',
        url: uploaded.url,
        createdAt: new Date().toISOString(),
      };
      await onLogoSaved(newLogo);
      onSelectLogoUrl(uploaded.url);
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  }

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
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
            <Sparkles className="h-3.5 w-3.5" />
            1:1 Design Workflow
          </div>
          <p className="mt-0.5 text-[11px] text-zinc-400">
            Logo → Headline & Content → Auto-Generate
          </p>
        </div>
        <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">
          1:1 FIXED
        </span>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {/* Step 1: Logo Gallery & Server Upload */}
        <div className="space-y-2.5 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
              1. Brand Logo Gallery
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-300 ring-1 ring-amber-500/30 hover:bg-amber-500/25">
              {uploadingLogo ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Upload className="h-3 w-3" />
              )}
              {uploadingLogo ? 'Saving...' : 'Upload Logo'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleUploadLogo}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onSelectLogoUrl('')}
              className={`flex h-14 flex-col items-center justify-center rounded-xl border text-[10px] font-medium transition ${
                !selectedLogoUrl
                  ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'
              }`}
            >
              No Logo
            </button>

            {logos.map((logo) => {
              const isSelected = selectedLogoUrl === logo.url;
              return (
                <div
                  key={logo.id}
                  onClick={() => onSelectLogoUrl(logo.url)}
                  className={`group relative flex h-14 cursor-pointer items-center justify-center rounded-xl border p-1.5 transition ${
                    isSelected
                      ? 'border-amber-500 bg-zinc-800 ring-1 ring-amber-500/40'
                      : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                  }`}
                  title={logo.name}
                >
                  <img
                    src={logo.url}
                    alt={logo.name}
                    className="max-h-full max-w-full object-contain"
                  />
                  {isSelected && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-zinc-950">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  )}
                  {!logo.id.startsWith('logo_kanso') && !logo.id.startsWith('logo_studio') && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteLogo(logo.id);
                      }}
                      className="absolute bottom-0.5 right-0.5 hidden rounded bg-zinc-900/90 p-0.5 text-zinc-400 hover:text-rose-400 group-hover:block"
                      title="Delete logo"
                    >
                      <Trash2 className="h-2.5 w-2.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Step 2: Headline & Content */}
        <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
            2. Headline & Content
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">
              Headline (Exact Display Title)
            </label>
            <input
              value={headline}
              onChange={(e) => onChangeHeadline(e.target.value)}
              placeholder="e.g., Calm focus beats another espresso."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs font-medium text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-zinc-400">
              Content / Supporting Message
            </label>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => onChangeContent(e.target.value)}
              placeholder="Write your post copy, offer details, or product story..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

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
              <label className="mb-1 block text-[11px] text-zinc-400">Style / Mood</label>
              <input
                value={tone}
                onChange={(e) => onChangeTone(e.target.value)}
                placeholder="Warm, editorial, bold"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
              />
            </div>
          </div>

          {/* Optional Product Photo Upload */}
          <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2">
            <div className="truncate text-[11px] text-zinc-400">
              {uploadedProductUrl ? 'Product photo attached ✓' : 'Optional Product Photo PNG'}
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

          {/* Step 3: One-Click Auto-Generate */}
          <button
            onClick={onAutoGenerateBest}
            disabled={autoBusy || (!headline.trim() && !content.trim())}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-zinc-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400 disabled:opacity-50"
          >
            {autoBusy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Auto-Generating Best 1:1 Design...
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4" />
                Auto-Generate Best Design (1:1)
              </>
            )}
          </button>
        </div>

        {/* Retrieved 4-Pillar Training Memory Transparency Card */}
        {retrievalContext && (
          <div className="space-y-2 rounded-2xl border border-sky-500/25 bg-sky-950/15 p-3.5 text-[11px]">
            <div className="flex items-center gap-1.5 font-semibold text-sky-300">
              <Brain className="h-3.5 w-3.5" />
              Trained Knowledge Applied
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
                  Idea: {i.title}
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

        {/* Alternate Theme Variations Generated */}
        {concepts.length > 0 && (
          <div className="space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Other Theme Variations
            </div>
            {concepts.map((concept) => {
              const isThisComposing = composeBusyId === concept.id;
              return (
                <div
                  key={concept.id}
                  className="space-y-2.5 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3 transition hover:border-amber-500/40"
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

                  <div className="flex items-center justify-between text-[10px] text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <Palette className="h-3 w-3 text-amber-400" />
                      {concept.headlineFont} + {concept.bodyFont}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => onComposeConcept(concept, false)}
                      disabled={Boolean(composeBusyId) || autoBusy}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 py-1.5 text-[11px] font-semibold text-white hover:bg-zinc-700 disabled:opacity-50"
                    >
                      {isThisComposing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Layers className="h-3.5 w-3.5 text-sky-400" />
                      )}
                      Editorial
                    </button>

                    <button
                      onClick={() => onComposeConcept(concept, true)}
                      disabled={Boolean(composeBusyId) || autoBusy}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-500/20 py-1.5 text-[11px] font-semibold text-amber-200 ring-1 ring-amber-500/40 hover:bg-amber-500/30 disabled:opacity-50"
                    >
                      {isThisComposing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="h-3.5 w-3.5 text-amber-400" />
                      )}
                      + AI Hero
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
