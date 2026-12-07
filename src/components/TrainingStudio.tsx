'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  BrainCircuit,
  Download,
  Eye,
  FileJson,
  ImagePlus,
  Lightbulb,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  ensureStudioFontsLoaded,
  renderFontSpecimenDataUrl,
} from '@/lib/canvas-renderer';
import { buildOpenAIHeaders, uploadStudioFile } from '@/lib/client-api';
import {
  type DesignKnowledgeItem,
  type FontTrainingItem,
  type IdeaVaultItem,
  type KnowledgeCategory,
  type LearnedPreferenceRule,
  type OpenAIConfigSettings,
  SOCIAL_FORMATS,
  type SocialFormatId,
  type VisualReferenceItem,
} from '@/lib/types';

interface TrainingStudioProps {
  knowledge: DesignKnowledgeItem[];
  references: VisualReferenceItem[];
  fonts: FontTrainingItem[];
  ideas: IdeaVaultItem[];
  preferences: LearnedPreferenceRule[];
  settings: OpenAIConfigSettings;
  allowOfflineDemo: boolean;
  onRefresh: () => Promise<void>;
  onStatusToast: (msg: string) => void;
}

type TrainingTab = 'knowledge' | 'references' | 'fonts' | 'ideas' | 'flywheel';

export function TrainingStudio({
  knowledge,
  references,
  fonts,
  ideas,
  preferences,
  settings,
  allowOfflineDemo,
  onRefresh,
  onStatusToast,
}: TrainingStudioProps) {
  const [activeTab, setActiveTab] = useState<TrainingTab>('references');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pillar 1: Knowledge form state
  const [kTitle, setKTitle] = useState('');
  const [kCategory, setKCategory] = useState<KnowledgeCategory>('hierarchy_grid');
  const [kContent, setKContent] = useState('');
  const [kPriority, setKPriority] = useState(9);

  // Pillar 2: Visual Reference form state
  const [refTitle, setRefTitle] = useState('');
  const [refFormat, setRefFormat] = useState<SocialFormatId>('instagram_portrait');
  const [refTags, setRefTags] = useState('editorial, luxury, product');
  const [refPreviewDataUrl, setRefPreviewDataUrl] = useState<string>('');
  const [refUploadedUrl, setRefUploadedUrl] = useState<string>('');

  // Pillar 3: Font Trainer form state
  const [fontMode, setFontMode] = useState<'google' | 'upload'>('google');
  const [fontFamily, setFontFamily] = useState('');
  const [fontUploadedUrl, setFontUploadedUrl] = useState<string | null>(null);
  const [fontSpecimenUrl, setFontSpecimenUrl] = useState<string>('');
  const [fontNotes, setFontNotes] = useState('');

  // Pillar 4: Idea Vault form state
  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaArchetype, setIdeaArchetype] = useState('bold_contrarian_statement');
  const [ideaHook, setIdeaHook] = useState('');
  const [ideaCopyStructure, setIdeaCopyStructure] = useState('');
  const [ideaVisualDir, setIdeaVisualDir] = useState('');
  const [ideaExample, setIdeaExample] = useState('');

  async function handleDelete(collection: string, id: string) {
    await fetch('/api/studio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_record', collection, id }),
    });
    await onRefresh();
    onStatusToast('Removed item from AI training memory.');
  }

  // ---- Pillar 1 Submit ----
  async function handleTrainKnowledge(e: React.FormEvent) {
    e.preventDefault();
    if (!kTitle.trim() || !kContent.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/train/knowledge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...buildOpenAIHeaders(settings),
        },
        body: JSON.stringify({
          title: kTitle,
          category: kCategory,
          content: kContent,
          priority: kPriority,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to train knowledge');
      setKTitle('');
      setKContent('');
      await onRefresh();
      onStatusToast(
        data.embeddedWithOpenAI
          ? 'Trained & vector-embedded Design Knowledge with OpenAI!'
          : 'Saved Design Knowledge rule to Studio memory!'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Training error');
    } finally {
      setBusy(false);
    }
  }

  // ---- Pillar 2 File Selection & Submit ----
  async function handleReferenceFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const reader = new FileReader();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image'));
        reader.readAsDataURL(file);
      });
      setRefPreviewDataUrl(dataUrl);
      if (!refTitle.trim()) {
        setRefTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
      }
      const uploaded = await uploadStudioFile(file, 'references');
      setRefUploadedUrl(uploaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleTrainReference(e: React.FormEvent) {
    e.preventDefault();
    if (!refUploadedUrl && !refPreviewDataUrl) {
      setError('Upload a reference graphic image (PNG/JPG/WebP) first.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/train/reference', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...buildOpenAIHeaders(settings),
        },
        body: JSON.stringify({
          title: refTitle || 'Custom Social Reference',
          imageUrl: refUploadedUrl || refPreviewDataUrl,
          visionDataUrl: refPreviewDataUrl,
          platformFormat: refFormat,
          tags: refTags.split(',').map((t) => t.trim()),
          allowOfflineDemo,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Reference training failed');
      setRefTitle('');
      setRefPreviewDataUrl('');
      setRefUploadedUrl('');
      await onRefresh();
      onStatusToast(
        data.analyzedWithVision
          ? 'OpenAI Vision extracted complete Design DNA & layout zones!'
          : 'Saved Reference card (Offline Preview DNA).'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reference training failed');
    } finally {
      setBusy(false);
    }
  }

  // ---- Pillar 3 Font Specimen Preview & Vision Training ----
  async function handleFontFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const uploaded = await uploadStudioFile(file, 'fonts');
      const cleanFamily =
        fontFamily.trim() || file.name.replace(/\.(ttf|otf|woff2?)$/i, '').replace(/[_-]+/g, ' ');
      setFontFamily(cleanFamily);
      setFontUploadedUrl(uploaded.url);

      await ensureStudioFontsLoaded([
        {
          id: 'temp_preview',
          family: cleanFamily,
          source: 'upload',
          fontUrl: uploaded.url,
          specimenDataUrl: null,
          weights: [400, 600, 700],
          profile: fonts[0]?.profile,
          embedding: null,
          createdAt: '',
        },
      ]);
      const specimen = await renderFontSpecimenDataUrl(cleanFamily, [400, 600, 700]);
      setFontSpecimenUrl(specimen);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Font upload failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateGoogleFontSpecimen() {
    if (!fontFamily.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await ensureStudioFontsLoaded([
        {
          id: 'temp_gf',
          family: fontFamily.trim(),
          source: 'google',
          fontUrl: null,
          specimenDataUrl: null,
          weights: [400, 600, 700, 800],
          profile: fonts[0]?.profile,
          embedding: null,
          createdAt: '',
        },
      ]);
      // Brief pause for Google Font stylesheet fetch before rendering specimen canvas
      await new Promise((r) => setTimeout(r, 450));
      const specimen = await renderFontSpecimenDataUrl(fontFamily.trim(), [400, 600, 700, 800]);
      setFontSpecimenUrl(specimen);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not render specimen');
    } finally {
      setBusy(false);
    }
  }

  async function handleTrainFont(e: React.FormEvent) {
    e.preventDefault();
    if (!fontFamily.trim()) return;
    setBusy(true);
    setError(null);
    try {
      let specimen = fontSpecimenUrl;
      if (!specimen) {
        await ensureStudioFontsLoaded([
          {
            id: 'temp_auto',
            family: fontFamily.trim(),
            source: fontMode,
            fontUrl: fontUploadedUrl,
            specimenDataUrl: null,
            weights: [400, 600, 700],
            profile: fonts[0]?.profile,
            embedding: null,
            createdAt: '',
          },
        ]);
        await new Promise((r) => setTimeout(r, 350));
        specimen = await renderFontSpecimenDataUrl(fontFamily.trim(), [400, 600, 700]);
        setFontSpecimenUrl(specimen);
      }

      const res = await fetch('/api/train/font', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...buildOpenAIHeaders(settings),
        },
        body: JSON.stringify({
          family: fontFamily.trim(),
          source: fontMode,
          fontUrl: fontUploadedUrl,
          specimenDataUrl: specimen,
          weights: [400, 500, 600, 700, 800],
          manualNotes: fontNotes,
          allowOfflineDemo,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Font training failed');
      setFontFamily('');
      setFontUploadedUrl(null);
      setFontSpecimenUrl('');
      setFontNotes('');
      await onRefresh();
      onStatusToast(
        data.analyzedWithVision
          ? `OpenAI Vision profiled "${data.item.family}" specimen & pairing rules!`
          : `Registered "${data.item.family}" typography profile.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Font training failed');
    } finally {
      setBusy(false);
    }
  }

  // ---- Pillar 4 Idea Vault Submit ----
  async function handleTrainIdea(e: React.FormEvent) {
    e.preventDefault();
    if (!ideaTitle.trim() || !ideaHook.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/train/idea', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...buildOpenAIHeaders(settings),
        },
        body: JSON.stringify({
          title: ideaTitle,
          archetype: ideaArchetype,
          hookFormula: ideaHook,
          copyStructure: ideaCopyStructure || 'Eyebrow + Punchy Headline + Proof Subhead + CTA',
          visualDirection:
            ideaVisualDir || 'Balanced asymmetric grid with 35% negative copy space',
          exampleHeadline: ideaExample,
          performanceScore: 9.2,
          isWinner: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to train idea');
      setIdeaTitle('');
      setIdeaHook('');
      setIdeaCopyStructure('');
      setIdeaVisualDir('');
      setIdeaExample('');
      await onRefresh();
      onStatusToast('Trained new Creative Hook Archetype into Idea Vault!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Idea training failed');
    } finally {
      setBusy(false);
    }
  }

  const tabs: Array<{
    id: TrainingTab;
    label: string;
    count: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'references',
      label: 'Visual References (DNA)',
      count: references.length,
      icon: <Eye className="h-4 w-4" />,
    },
    {
      id: 'fonts',
      label: 'Font Usage & Specimens',
      count: fonts.length,
      icon: <Type className="h-4 w-4" />,
    },
    {
      id: 'knowledge',
      label: 'Design Knowledge',
      count: knowledge.length,
      icon: <BookOpen className="h-4 w-4" />,
    },
    {
      id: 'ideas',
      label: 'Idea & Hook Vault',
      count: ideas.length,
      icon: <Lightbulb className="h-4 w-4" />,
    },
    {
      id: 'flywheel',
      label: 'Learned Taste & Vision SFT',
      count: preferences.length,
      icon: <BrainCircuit className="h-4 w-4" />,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-6 py-6 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-gradient-to-r from-zinc-900 via-zinc-900/90 to-amber-950/25 p-6 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            4-Pillar Designer Brain + Vision SFT
          </div>
          <h1 className="mt-2 text-xl font-bold text-white">
            Train Your AI Graphic Designer’s Taste, Fonts & Visual Memory
          </h1>
          <p className="mt-1 text-xs text-zinc-400 max-w-2xl">
            Every design rule, swipe-file reference, font specimen, and campaign hook you train here is vector-indexed and injected into OpenAI’s Strategist, Art Director, and Vision Critic in real time.
          </p>
        </div>

        <a
          href="/api/train/export-sft"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
        >
          <Download className="h-4 w-4" />
          Export OpenAI Vision SFT (.jsonl)
        </a>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-3">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              setError(null);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
              activeTab === tab.id
                ? 'bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/15'
                : 'border border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800'
            }`}
          >
            {tab.icon}
            {tab.label}
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] ${
                activeTab === tab.id
                  ? 'bg-zinc-950/20 text-zinc-950'
                  : 'bg-zinc-800 text-zinc-400'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* ==========================================
          TAB: VISUAL REFERENCES (DESIGN DNA)
          ========================================== */}
      {activeTab === 'references' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleTrainReference}
            className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 lg:col-span-4 h-fit"
          >
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <ImagePlus className="h-4 w-4 text-amber-400" />
              Train New Visual Reference
            </h2>
            <p className="text-xs text-zinc-400">
              Upload any high-performing social post or agency benchmark. OpenAI Vision reverse-engineers its grid, normalized layout zones, palette, and typography recipe into reusable <code className="text-amber-300">DesignDNA</code>.
            </p>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-700 bg-zinc-950/60 p-5 text-center hover:border-amber-500/60">
              {refPreviewDataUrl ? (
                <img
                  src={refPreviewDataUrl}
                  alt="Reference preview"
                  className="max-h-52 rounded-lg object-contain"
                />
              ) : (
                <>
                  <Upload className="h-6 w-6 text-zinc-400" />
                  <span className="mt-2 text-xs font-medium text-zinc-300">
                    Click to upload PNG, JPG, or WebP reference
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleReferenceFileSelect}
                className="hidden"
              />
            </label>

            <div>
              <label className="mb-1 block text-xs text-zinc-300">Reference Title</label>
              <input
                value={refTitle}
                onChange={(e) => setRefTitle(e.target.value)}
                placeholder="e.g., Aesop Minimal Product Pedestal"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-300">Target Format</label>
              <select
                value={refFormat}
                onChange={(e) => setRefFormat(e.target.value as SocialFormatId)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              >
                {Object.values(SOCIAL_FORMATS).map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-300">Style & Industry Tags</label>
              <input
                value={refTags}
                onChange={(e) => setRefTags(e.target.value)}
                placeholder="editorial, skincare, serif, warm"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Extract Design DNA with OpenAI Vision
            </button>
          </form>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-8">
            {references.map((ref) => (
              <div
                key={ref.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50"
              >
                <div className="relative flex h-56 items-center justify-center bg-zinc-950 p-3">
                  <img
                    src={ref.imageUrl}
                    alt={ref.title}
                    className="max-h-full rounded-lg object-contain shadow-md"
                  />
                  <button
                    onClick={() => handleDelete('references', ref.id)}
                    className="absolute right-3 top-3 rounded-lg bg-zinc-900/90 p-1.5 text-zinc-400 hover:text-rose-400"
                    title="Delete reference"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white">{ref.title}</h3>
                      <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-mono text-amber-300">
                        {ref.dna.compositionArchetype}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">
                      {ref.dna.whyItWorks}
                    </p>
                  </div>

                  <div className="space-y-2 border-t border-zinc-800/80 pt-3">
                    <div className="flex items-center justify-between text-[11px] text-zinc-400">
                      <span>
                        Grid: {ref.dna.gridColumns} cols • Whitespace:{' '}
                        {Math.round(ref.dna.whitespaceRatio * 100)}%
                      </span>
                      <div className="flex items-center gap-1.5">
                        {[
                          ref.dna.backgroundHex,
                          ref.dna.primaryTextHex,
                          ref.dna.accentHex,
                        ].map((hex, i) => (
                          <span
                            key={i}
                            className="h-4 w-4 rounded-full border border-white/20"
                            style={{ backgroundColor: hex }}
                            title={hex}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {ref.tags.map((t, idx) => (
                        <span
                          key={idx}
                          className="rounded-md bg-zinc-800/80 px-2 py-0.5 text-[10px] text-zinc-300"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==========================================
          TAB: FONT USAGE & SPECIMEN TRAINER
          ========================================== */}
      {activeTab === 'fonts' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleTrainFont}
            className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 lg:col-span-5 h-fit"
          >
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Type className="h-4 w-4 text-amber-400" />
              Train Custom Brand Font or Google Font
            </h2>
            <p className="text-xs text-zinc-400">
              Renders a live browser <code className="text-amber-300">&lt;canvas&gt;</code> specimen sheet so OpenAI Vision can inspect glyph contrast, x-height, uppercase legibility, tracking, and pairing rules.
            </p>

            <div className="grid grid-cols-2 gap-2 rounded-xl bg-zinc-950 p-1">
              <button
                type="button"
                onClick={() => setFontMode('google')}
                className={`rounded-lg py-1.5 text-xs font-medium ${
                  fontMode === 'google'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Google Font Family
              </button>
              <button
                type="button"
                onClick={() => setFontMode('upload')}
                className={`rounded-lg py-1.5 text-xs font-medium ${
                  fontMode === 'upload'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Upload .TTF / .OTF / .WOFF2
              </button>
            </div>

            {fontMode === 'upload' && (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-700 bg-zinc-950/60 p-4 text-xs text-zinc-300 hover:border-amber-500/60">
                <Upload className="h-4 w-4 text-amber-400" />
                <span>{fontUploadedUrl ? 'Font binary uploaded ✓' : 'Select .ttf, .otf, or .woff2 font file'}</span>
                <input
                  type="file"
                  accept=".ttf,.otf,.woff,.woff2"
                  onChange={handleFontFileUpload}
                  className="hidden"
                />
              </label>
            )}

            <div className="flex gap-2">
              <input
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value)}
                placeholder={fontMode === 'google' ? 'e.g., Fraunces, Outfit, Oswald' : 'Brand Font Family Name'}
                className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
              {fontMode === 'google' && (
                <button
                  type="button"
                  onClick={handleGenerateGoogleFontSpecimen}
                  disabled={busy || !fontFamily.trim()}
                  className="rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
                >
                  Preview Specimen
                </button>
              )}
            </div>

            {fontSpecimenUrl && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-zinc-400">
                  Rendered Specimen Sheet (Sent to OpenAI Vision):
                </div>
                <img
                  src={fontSpecimenUrl}
                  alt="Font specimen"
                  className="w-full rounded-xl border border-zinc-800 object-contain"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs text-zinc-300">
                Brand Usage Hint (Optional)
              </label>
              <input
                value={fontNotes}
                onChange={(e) => setFontNotes(e.target.value)}
                placeholder="e.g., Use strictly for luxury campaign headlines, never all-caps"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              disabled={busy || !fontFamily.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Profile Typography with OpenAI Vision
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {fonts.map((f) => (
              <div
                key={f.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="text-lg font-bold text-white"
                        style={{ fontFamily: `"${f.family}", sans-serif` }}
                      >
                        {f.family}
                      </span>
                      <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                        {f.profile.classification}
                      </span>
                      <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-400">
                        {f.source === 'upload' ? 'Custom Font Binary' : 'Google Font'}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {f.profile.vibeTags.map((v, idx) => (
                        <span
                          key={idx}
                          className="rounded bg-zinc-800/90 px-2 py-0.5 text-[10px] text-zinc-300"
                        >
                          {v}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete('fonts', f.id)}
                    className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl bg-zinc-950/70 p-2.5 text-[11px] text-zinc-300">
                  <div>
                    <span className="text-zinc-500">Headline Leading:</span>{' '}
                    <strong className="font-mono">{f.profile.idealHeadlineLineHeight}</strong>
                  </div>
                  <div>
                    <span className="text-zinc-500">Tracking:</span>{' '}
                    <strong className="font-mono">{f.profile.idealHeadlineTrackingEm}em</strong>
                  </div>
                  <div>
                    <span className="text-zinc-500">Uppercase:</span>{' '}
                    <strong className="capitalize">{f.profile.uppercaseSuitability}</strong>
                  </div>
                </div>

                <p className="text-xs text-zinc-300">
                  <strong className="text-emerald-400">Pairing Rule:</strong> {f.profile.pairingRule}
                </p>
                <p className="text-[11px] text-zinc-400">
                  <strong className="text-rose-400">Avoid:</strong> {f.profile.avoidRule}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==========================================
          TAB: DESIGN KNOWLEDGE PLAYBOOKS
          ========================================== */}
      {activeTab === 'knowledge' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleTrainKnowledge}
            className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 lg:col-span-4 h-fit"
          >
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Plus className="h-4 w-4 text-amber-400" />
              Teach Design Principle / Brand Rule
            </h2>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Rule Title</label>
              <input
                value={kTitle}
                onChange={(e) => setKTitle(e.target.value)}
                placeholder="e.g., Luxury Minimalist Margin Budget"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Knowledge Domain</label>
              <select
                value={kCategory}
                onChange={(e) => setKCategory(e.target.value as KnowledgeCategory)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              >
                <option value="hierarchy_grid">Hierarchy & Grid Systems</option>
                <option value="color_contrast">Color Theory & Contrast Scrims</option>
                <option value="typography_craft">Typography & Micro-Kerning</option>
                <option value="platform_safe_zones">Social Platform UI Safe Zones</option>
                <option value="visual_composition">Photography & Negative Space</option>
                <option value="carousel_storytelling">Carousel Pacing & Storytelling</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">
                Actionable Design Instruction
              </label>
              <textarea
                rows={4}
                value={kContent}
                onChange={(e) => setKContent(e.target.value)}
                placeholder="Specify concrete visual ratios, spacing rules, contrast requirements, or brand guardrails..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">
                Enforcement Weight ({kPriority}/10)
              </label>
              <input
                type="range"
                min={1}
                max={10}
                value={kPriority}
                onChange={(e) => setKPriority(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Embed & Train Design Knowledge
            </button>
          </form>

          <div className="space-y-3 lg:col-span-8">
            {knowledge.map((k) => (
              <div
                key={k.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-sky-300">
                      {k.category.replace(/_/g, ' ')}
                    </span>
                    <h3 className="text-sm font-semibold text-white">{k.title}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-zinc-400">
                      Priority {k.priority}/10
                    </span>
                    <button
                      onClick={() => handleDelete('knowledge', k.id)}
                      className="rounded-lg p-1 text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">{k.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==========================================
          TAB: IDEA & HOOK VAULT
          ========================================== */}
      {activeTab === 'ideas' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleTrainIdea}
            className="space-y-3.5 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 lg:col-span-4 h-fit"
          >
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Lightbulb className="h-4 w-4 text-amber-400" />
              Train Social Concept & Hook Formula
            </h2>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Concept Title</label>
              <input
                value={ideaTitle}
                onChange={(e) => setIdeaTitle(e.target.value)}
                placeholder="e.g., Myth vs. Reality Split Card"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Archetype Slug</label>
              <input
                value={ideaArchetype}
                onChange={(e) => setIdeaArchetype(e.target.value)}
                placeholder="myth_vs_reality_split"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Scroll-Stopping Hook Formula</label>
              <input
                value={ideaHook}
                onChange={(e) => setIdeaHook(e.target.value)}
                placeholder="Most people think [Myth]. Top performers do [Truth]."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Visual Layout Synergy</label>
              <textarea
                rows={2}
                value={ideaVisualDir}
                onChange={(e) => setIdeaVisualDir(e.target.value)}
                placeholder="High-contrast two-tone card container with bold accent badge..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-300">Benchmark Example Headline</label>
              <input
                value={ideaExample}
                onChange={(e) => setIdeaExample(e.target.value)}
                placeholder="Posting daily won't save weak creative."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Train Idea Archetype
            </button>
          </form>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-8">
            {ideas.map((idea) => (
              <div
                key={idea.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-mono text-amber-300">
                      {idea.archetype}
                    </span>
                    <h3 className="mt-1 text-sm font-semibold text-white">{idea.title}</h3>
                  </div>
                  <button
                    onClick={() => handleDelete('ideas', idea.id)}
                    className="rounded-lg p-1 text-zinc-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-xs text-zinc-300">
                  <strong className="text-zinc-400">Formula:</strong> {idea.hookFormula}
                </p>
                <p className="text-xs text-zinc-400">
                  <strong>Visual Direction:</strong> {idea.visualDirection}
                </p>
                {idea.exampleHeadline && (
                  <div className="rounded-xl bg-zinc-950 px-3 py-2 text-xs italic text-amber-200/90">
                    “{idea.exampleHeadline}”
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==========================================
          TAB: LEARNED PREFERENCES & VISION SFT
          ========================================== */}
      {activeTab === 'flywheel' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 lg:col-span-5 h-fit">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <FileJson className="h-4 w-4 text-amber-400" />
              OpenAI Vision Supervised Fine-Tuning (SFT)
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Whenever you refine an AI-generated layout on the Studio Canvas and click{' '}
              <strong className="text-zinc-200">“Teach AI My Edits”</strong>, the studio diffs your typography, spacing, and color adjustments into instant episodic rules—and compiles gold-standard multimodal <code className="text-amber-300">.jsonl</code> training lines ready for OpenAI <code className="text-amber-300">/v1/fine_tuning/jobs</code>.
            </p>
            <a
              href="/api/train/export-sft"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
            >
              <Download className="h-4 w-4" />
              Download Multimodal SFT Dataset (.jsonl)
            </a>
          </div>

          <div className="space-y-3 lg:col-span-7">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Active Learned Human Preference Rules ({preferences.length})
            </h3>
            {preferences.map((pref) => (
              <div
                key={pref.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                    {pref.brandName}
                  </span>
                  <button
                    onClick={() => handleDelete('preferences', pref.id)}
                    className="rounded-lg p-1 text-zinc-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-xs font-medium text-white">{pref.summaryRule}</p>
                <p className="text-[11px] text-zinc-500">Source diff: {pref.sourceDiffSummary}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
