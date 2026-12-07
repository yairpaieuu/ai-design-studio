'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  BrainCircuit,
  CheckCircle2,
  FolderOpen,
  KeyRound,
  Palette,
  Save,
  Settings,
  Sparkles,
} from 'lucide-react';
import {
  CreativePipelinePanel,
  type RetrievalContextSummary,
} from '@/components/CreativePipelinePanel';
import { InteractiveCanvas } from '@/components/InteractiveCanvas';
import { LayerInspector } from '@/components/LayerInspector';
import { SettingsModal } from '@/components/SettingsModal';
import { TrainingStudio } from '@/components/TrainingStudio';
import { exportCleanSlidePngDataUrl } from '@/lib/canvas-renderer';
import {
  buildOpenAIHeaders,
  DEFAULT_CLIENT_SETTINGS,
  loadClientSettings,
  saveClientSettings,
} from '@/lib/client-api';
import { sanitizeSlideForFormat } from '@/lib/slide-utils';
import {
  SEED_DESIGN_KNOWLEDGE,
  SEED_IDEA_VAULT,
  SEED_LEARNED_PREFERENCES,
  SEED_STARTER_PROJECT,
  SEED_TRAINED_FONTS,
  SEED_VISUAL_REFERENCES,
} from '@/lib/seed-data';
import {
  type CreativeConceptPitch,
  type CritiqueReport,
  type DesignKnowledgeItem,
  type DesignProject,
  type DesignSlide,
  type FontTrainingItem,
  type IdeaVaultItem,
  type LearnedPreferenceRule,
  type OpenAIConfigSettings,
  SOCIAL_FORMATS,
  type SocialFormatId,
  type VisualReferenceItem,
} from '@/lib/types';

export function StudioApp() {
  const [workspaceMode, setWorkspaceMode] = useState<'studio' | 'train'>('studio');

  // Persisted 4-pillar memory (pre-populated with starter seeds for zero-flash initial render)
  const [knowledge, setKnowledge] = useState<DesignKnowledgeItem[]>(SEED_DESIGN_KNOWLEDGE);
  const [references, setReferences] = useState<VisualReferenceItem[]>(SEED_VISUAL_REFERENCES);
  const [fonts, setFonts] = useState<FontTrainingItem[]>(SEED_TRAINED_FONTS);
  const [ideas, setIdeas] = useState<IdeaVaultItem[]>(SEED_IDEA_VAULT);
  const [preferences, setPreferences] = useState<LearnedPreferenceRule[]>(SEED_LEARNED_PREFERENCES);
  const [projects, setProjects] = useState<DesignProject[]>([SEED_STARTER_PROJECT]);

  // OpenAI & Hostinger Meta
  const [settings, setSettings] = useState<OpenAIConfigSettings>(DEFAULT_CLIENT_SETTINGS);
  const [hasServerApiKey, setHasServerApiKey] = useState(false);
  const [allowOfflineDemo, setAllowOfflineDemo] = useState(true);
  const [storageInfo, setStorageInfo] = useState<{
    database: 'mysql' | 'local_json';
    objectStorage: 's3_r2' | 'local_public';
  }>({ database: 'local_json', objectStorage: 'local_public' });
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Active Design Project State
  const [activeProject, setActiveProject] = useState<DesignProject>(SEED_STARTER_PROJECT);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>('layer_headline');
  const [slideCount, setSlideCount] = useState(1);
  const [uploadedProductUrl, setUploadedProductUrl] = useState('');

  // Pipeline Execution State
  const [concepts, setConcepts] = useState<CreativeConceptPitch[]>([]);
  const [strategistNote, setStrategistNote] = useState('');
  const [retrievalContext, setRetrievalContext] = useState<RetrievalContextSummary | null>(null);
  const [ideateBusy, setIdeateBusy] = useState(false);
  const [composeBusyId, setComposeBusyId] = useState<string | null>(null);
  const [critiqueBusy, setCritiqueBusy] = useState(false);
  const [teachBusy, setTeachBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4500);
  }, []);

  const refreshStudioData = useCallback(async () => {
    try {
      const res = await fetch('/api/studio');
      if (!res.ok) return;
      const data = await res.json();
      setKnowledge(data.knowledge || []);
      setReferences(data.references || []);
      setFonts(data.fonts || []);
      setIdeas(data.ideas || []);
      setPreferences(data.preferences || []);
      if (Array.isArray(data.projects) && data.projects.length > 0) {
        setProjects(data.projects);
      }
      if (data.meta) {
        setHasServerApiKey(Boolean(data.meta.hasServerApiKey));
        if (data.meta.storage) setStorageInfo(data.meta.storage);
      }
    } catch {
      // ignore initial offline load errors
    }
  }, []);

  useEffect(() => {
    setSettings(loadClientSettings());
    refreshStudioData();
  }, [refreshStudioData]);

  const isOpenAIConnected = hasServerApiKey || settings.apiKey.trim().length > 10;

  // Smart Cross-Format Resize & Layer Reflow
  function handleSmartFormatChange(nextFormatId: SocialFormatId) {
    const prevSpec = SOCIAL_FORMATS[activeProject.format] || SOCIAL_FORMATS.instagram_portrait;
    const nextSpec = SOCIAL_FORMATS[nextFormatId] || SOCIAL_FORMATS.instagram_portrait;
    const scaleX = nextSpec.width / prevSpec.width;
    const scaleY = nextSpec.height / prevSpec.height;

    const reflowedSlides: DesignSlide[] = activeProject.slides.map((slide) => {
      const mapped: DesignSlide = {
        ...slide,
        layers: slide.layers.map((layer) => {
          if (layer.type === 'scrim') {
            return { ...layer, x: 0, y: 0, width: nextSpec.width, height: nextSpec.height };
          }
          return {
            ...layer,
            x: Math.round(layer.x * scaleX),
            y: Math.round(layer.y * scaleY),
            width: Math.round(layer.width * scaleX),
            height: Math.round(layer.height * Math.max(0.85, Math.min(1.25, scaleY))),
          };
        }),
      };
      return sanitizeSlideForFormat(mapped, nextSpec);
    });

    setActiveProject((prev) => ({
      ...prev,
      format: nextFormatId,
      width: nextSpec.width,
      height: nextSpec.height,
      slides: reflowedSlides,
    }));
    showToast(`Smart-reflowed layout to ${nextSpec.label} (${nextSpec.width}×${nextSpec.height})`);
  }

  // Stage 1: Creative Strategist Ideation
  async function handleRunIdeate() {
    setIdeateBusy(true);
    try {
      const res = await fetch('/api/ai/ideate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...buildOpenAIHeaders(settings),
        },
        body: JSON.stringify({
          brandName: activeProject.brandName,
          brief: activeProject.brief,
          targetAudience: activeProject.targetAudience,
          tone: activeProject.tone,
          format: activeProject.format,
          slideCount,
          allowOfflineDemo,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ideation failed');
      setConcepts(data.concepts || []);
      setStrategistNote(data.strategistNote || '');
      setRetrievalContext(data.retrievalContext || null);
      showToast(
        data.mode === 'openai_live'
          ? 'OpenAI Strategist pitched 3 concepts using your trained design memory!'
          : 'Generated 3 preview concepts (connect OpenAI API key for live GPT-6 ideation).'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ideation failed');
    } finally {
      setIdeateBusy(false);
    }
  }

  // Stage 2 & 3: Optional GPT-Image Hero Synthesis + Editable Scene-Graph Composition
  async function handleComposeConcept(
    concept: CreativeConceptPitch,
    withAiHeroImage: boolean
  ) {
    setComposeBusyId(concept.id);
    try {
      let heroImageUrl = '';
      if (withAiHeroImage) {
        if (!isOpenAIConnected) {
          showToast(
            'Connect your OpenAI API key in Settings to generate GPT-Image photos — composing Editorial Layout instead.'
          );
        } else {
          showToast(`Generating negative-space hero asset with ${settings.imageModel}...`);
          const imgRes = await fetch('/api/ai/generate-asset', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...buildOpenAIHeaders(settings),
            },
            body: JSON.stringify({
              prompt: concept.negativeSpaceImagePrompt,
              format: activeProject.format,
            }),
          });
          const imgData = await imgRes.json();
          if (!imgRes.ok) throw new Error(imgData.error || 'Image synthesis failed');
          heroImageUrl = imgData.imageUrl || '';
        }
      }

      const compRes = await fetch('/api/ai/compose', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...buildOpenAIHeaders(settings),
        },
        body: JSON.stringify({
          concept,
          brandName: activeProject.brandName,
          format: activeProject.format,
          heroImageUrl,
          uploadedProductUrl,
          slideCount,
          allowOfflineDemo,
        }),
      });
      const compData = await compRes.json();
      if (!compRes.ok) throw new Error(compData.error || 'Layout composition failed');

      const composedSlides: DesignSlide[] = compData.slides || [];
      if (composedSlides.length > 0) {
        const nextProject: DesignProject = {
          ...activeProject,
          name: `${activeProject.brandName} — ${concept.conceptName}`,
          slides: composedSlides,
          originalAiSlides: structuredClone(composedSlides),
          selectedConcept: concept,
          latestCritique: null,
          updatedAt: new Date().toISOString(),
        };
        setActiveProject(nextProject);
        setActiveSlideIndex(0);
        setSelectedLayerId(composedSlides[0]?.layers[1]?.id || composedSlides[0]?.layers[0]?.id || null);
        showToast(
          compData.mode === 'openai_live'
            ? 'Composed editable layered design on canvas!'
            : 'Composed preview layout on canvas!'
        );
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Composition failed');
    } finally {
      setComposeBusyId(null);
    }
  }

  // Stage 4: Senior Vision Design Critic Loop
  async function handleRunCritique() {
    const currentSlide = activeProject.slides[activeSlideIndex];
    if (!currentSlide) return;
    setCritiqueBusy(true);
    try {
      const formatSpec = SOCIAL_FORMATS[activeProject.format] || SOCIAL_FORMATS.instagram_portrait;
      const renderedPngDataUrl = await exportCleanSlidePngDataUrl(
        currentSlide,
        formatSpec.width,
        formatSpec.height,
        fonts
      );

      const res = await fetch('/api/ai/critique', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...buildOpenAIHeaders(settings),
        },
        body: JSON.stringify({
          slide: currentSlide,
          renderedPngDataUrl,
          format: activeProject.format,
          allowOfflineDemo,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Vision critique failed');

      const report: CritiqueReport = data.report;
      setActiveProject((prev) => ({
        ...prev,
        latestCritique: report,
      }));
      showToast(`Vision Critic scored slide ${report.overallScore.toFixed(1)}/10!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Vision critique failed');
    } finally {
      setCritiqueBusy(false);
    }
  }

  function handleApplyCritiquePatch(patchedSlide: DesignSlide) {
    setActiveProject((prev) => ({
      ...prev,
      slides: prev.slides.map((s, idx) => (idx === activeSlideIndex ? patchedSlide : s)),
    }));
    showToast('Applied Senior Creative Director layout refinements!');
  }

  // Save Project & Distill Human Edit Preferences
  async function handleSaveProjectOnly() {
    const res = await fetch('/api/studio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'save_project',
        project: activeProject,
      }),
    });
    if (res.ok) {
      await refreshStudioData();
      showToast('Saved project to Studio database.');
    }
  }

  async function handleTeachAiEdits(designerNote: string) {
    setTeachBusy(true);
    try {
      await fetch('/api/studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_project',
          project: { ...activeProject, approvedForFineTuning: true },
        }),
      });

      const res = await fetch('/api/train/preference', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...buildOpenAIHeaders(settings),
        },
        body: JSON.stringify({
          brandName: activeProject.brandName,
          originalSlides: activeProject.originalAiSlides,
          editedSlides: activeProject.slides,
          designerNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to record preference');
      await refreshStudioData();
      showToast('Learned new layout preference rule from your canvas edits!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Preference training failed');
    } finally {
      setTeachBusy(false);
    }
  }

  const activeSlide = activeProject.slides[activeSlideIndex] || activeProject.slides[0];

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-zinc-950 text-zinc-100">
      {/* Top Studio Navigation Bar */}
      <header className="flex shrink-0 items-center justify-between border-b border-zinc-800 bg-zinc-950 px-5 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-zinc-950 shadow-lg shadow-amber-500/20">
            <Palette className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-tight text-white">
                AI Design Studio
              </span>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                OpenAI Powered
              </span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Trainable Human-Like Social Media Graphic Designer
            </p>
          </div>
        </div>

        {/* Center Mode Switcher */}
        <div className="flex items-center gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-900 p-1">
          <button
            onClick={() => setWorkspaceMode('studio')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
              workspaceMode === 'studio'
                ? 'bg-amber-500 text-zinc-950 shadow'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Creative Design Studio
          </button>
          <button
            onClick={() => setWorkspaceMode('train')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
              workspaceMode === 'train'
                ? 'bg-amber-500 text-zinc-950 shadow'
                : 'text-zinc-300 hover:text-white'
            }`}
          >
            <BrainCircuit className="h-3.5 w-3.5" />
            Train Designer Brain
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                workspaceMode === 'train'
                  ? 'bg-zinc-950/20 text-zinc-950'
                  : 'bg-zinc-800 text-amber-300'
              }`}
            >
              {knowledge.length + references.length + fonts.length + ideas.length}
            </span>
          </button>
        </div>

        {/* Right Controls: Saved Projects, Save, OpenAI Key Settings */}
        <div className="flex items-center gap-2">
          {workspaceMode === 'studio' && (
            <>
              <div className="hidden items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 xl:flex">
                <FolderOpen className="h-3.5 w-3.5 text-zinc-400" />
                <select
                  value={activeProject.id}
                  onChange={(e) => {
                    const found = projects.find((p) => p.id === e.target.value);
                    if (found) {
                      setActiveProject(found);
                      setActiveSlideIndex(0);
                      setSelectedLayerId(found.slides[0]?.layers[0]?.id || null);
                    }
                  }}
                  className="max-w-[180px] bg-transparent text-xs text-zinc-200 focus:outline-none"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id} className="bg-zinc-900">
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={handleSaveProjectOnly}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
              >
                <Save className="h-3.5 w-3.5 text-emerald-400" />
                Save
              </button>
            </>
          )}

          <button
            onClick={() => setSettingsOpen(true)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              isOpenAIConnected
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                : 'border-amber-500/50 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
            }`}
          >
            {isOpenAIConnected ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                OpenAI Live
              </>
            ) : (
              <>
                <KeyRound className="h-3.5 w-3.5" />
                Connect OpenAI Key
              </>
            )}
            <Settings className="ml-0.5 h-3.5 w-3.5 opacity-75" />
          </button>
        </div>
      </header>

      {/* Main Workspace Body */}
      {workspaceMode === 'train' ? (
        <main className="flex-1 overflow-y-auto">
          <TrainingStudio
            knowledge={knowledge}
            references={references}
            fonts={fonts}
            ideas={ideas}
            preferences={preferences}
            settings={settings}
            allowOfflineDemo={allowOfflineDemo}
            onRefresh={refreshStudioData}
            onStatusToast={showToast}
          />
        </main>
      ) : (
        <main className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
          {/* Left 3 Columns: Creative Brief & Multi-Agent Ideation */}
          <div className="overflow-hidden lg:col-span-3">
            <CreativePipelinePanel
              brandName={activeProject.brandName}
              onChangeBrandName={(brandName) =>
                setActiveProject((p) => ({ ...p, brandName }))
              }
              brief={activeProject.brief}
              onChangeBrief={(brief) => setActiveProject((p) => ({ ...p, brief }))}
              targetAudience={activeProject.targetAudience}
              onChangeAudience={(targetAudience) =>
                setActiveProject((p) => ({ ...p, targetAudience }))
              }
              tone={activeProject.tone}
              onChangeTone={(tone) => setActiveProject((p) => ({ ...p, tone }))}
              formatId={activeProject.format}
              onChangeFormat={handleSmartFormatChange}
              slideCount={slideCount}
              onChangeSlideCount={setSlideCount}
              uploadedProductUrl={uploadedProductUrl}
              onChangeUploadedProductUrl={setUploadedProductUrl}
              concepts={concepts}
              strategistNote={strategistNote}
              retrievalContext={retrievalContext}
              ideateBusy={ideateBusy}
              composeBusyId={composeBusyId}
              onRunIdeate={handleRunIdeate}
              onComposeConcept={handleComposeConcept}
            />
          </div>

          {/* Center 6 Columns: Interactive Layered Canvas */}
          <div className="overflow-hidden bg-[radial-gradient(circle_at_center,#18181b_0%,#09090b_100%)] lg:col-span-6">
            <InteractiveCanvas
              slides={activeProject.slides}
              activeSlideIndex={activeSlideIndex}
              onSelectSlide={setActiveSlideIndex}
              onUpdateSlides={(slides) => setActiveProject((p) => ({ ...p, slides }))}
              formatId={activeProject.format}
              onChangeFormat={handleSmartFormatChange}
              selectedLayerId={selectedLayerId}
              onSelectLayer={setSelectedLayerId}
              fonts={fonts}
              onStatusToast={showToast}
            />
          </div>

          {/* Right 3 Columns: Layer/Typography Inspector & Senior Vision Critic */}
          <div className="overflow-hidden lg:col-span-3">
            {activeSlide && (
              <LayerInspector
                slide={activeSlide}
                onUpdateSlide={(updatedSlide) =>
                  setActiveProject((p) => ({
                    ...p,
                    slides: p.slides.map((s, idx) =>
                      idx === activeSlideIndex ? updatedSlide : s
                    ),
                  }))
                }
                selectedLayerId={selectedLayerId}
                onSelectLayer={setSelectedLayerId}
                fonts={fonts}
                critique={activeProject.latestCritique}
                critiqueBusy={critiqueBusy}
                onRunCritique={handleRunCritique}
                onApplyCritiquePatch={handleApplyCritiquePatch}
                onTeachAiEdits={handleTeachAiEdits}
                teachBusy={teachBusy}
              />
            )}
          </div>
        </main>
      )}

      {/* Toast Notification Pill */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl border border-amber-500/40 bg-zinc-900/95 px-4 py-3 text-xs font-medium text-amber-100 shadow-2xl backdrop-blur">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Settings & Infrastructure Modal */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSave={(next) => {
          setSettings(next);
          saveClientSettings(next);
          showToast('Saved OpenAI model & API configuration.');
        }}
        hasServerApiKey={hasServerApiKey}
        allowOfflineDemo={allowOfflineDemo}
        onToggleOfflineDemo={setAllowOfflineDemo}
        storageInfo={storageInfo}
      />
    </div>
  );
}
