'use client';

import React, { useState } from 'react';
import { CheckCircle2, Database, KeyRound, Server, Sparkles, X } from 'lucide-react';
import type { OpenAIConfigSettings } from '@/lib/types';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: OpenAIConfigSettings;
  onSave: (next: OpenAIConfigSettings) => void;
  hasServerApiKey: boolean;
  allowOfflineDemo: boolean;
  onToggleOfflineDemo: (val: boolean) => void;
  storageInfo: {
    database: 'mysql' | 'local_json';
    objectStorage: 's3_r2' | 'local_public';
  };
}

const TEXT_VISION_MODELS = [
  'gpt-6.2-astra',
  'gpt-6.2-sol',
  'gpt-6.1-terra',
  'gpt-6-luna',
  'gpt-5.4',
  'gpt-4.1',
  'gpt-4o',
];

const IMAGE_MODELS = [
  'gpt-image-2.6-flare',
  'gpt-image-2.6-sunburst',
  'gpt-image-2.5-sunburst',
  'gpt-image-2.5-flare',
];

const EMBEDDING_MODELS = ['text-embedding-3-small', 'text-embedding-3-large'];

export function SettingsModal({
  open,
  onClose,
  settings,
  onSave,
  hasServerApiKey,
  allowOfflineDemo,
  onToggleOfflineDemo,
  storageInfo,
}: SettingsModalProps) {
  const [draft, setDraft] = useState<OpenAIConfigSettings>(settings);

  if (!open) return null;

  const isConnected = hasServerApiKey || draft.apiKey.trim().length > 10;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold">OpenAI API & Hostinger Infrastructure</h2>
              <p className="text-xs text-zinc-400">
                Configure model tiers for ideation, vision training, layout, and image assets
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-5 max-h-[78vh] overflow-y-auto">
          {/* Connection Status */}
          <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/70 px-4 py-3">
            <div className="flex items-center gap-2.5 text-xs">
              <CheckCircle2
                className={`h-4 w-4 ${isConnected ? 'text-emerald-400' : 'text-amber-400'}`}
              />
              <span>
                {hasServerApiKey
                  ? 'Server OPENAI_API_KEY detected in environment'
                  : draft.apiKey.trim()
                    ? 'Browser OpenAI API Key configured'
                    : 'No OpenAI API Key set yet (Offline Demo fallback available)'}
              </span>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                isConnected
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-amber-500/15 text-amber-300'
              }`}
            >
              {isConnected ? 'LIVE OPENAI' : 'DEMO READY'}
            </span>
          </div>

          {/* API Key Input */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              OpenAI API Key {hasServerApiKey && '(Optional override — server key already active)'}
            </label>
            <input
              type="password"
              value={draft.apiKey}
              onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
              placeholder="sk-proj-..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-zinc-500">
              Saved locally in your browser or set <code className="text-zinc-300">OPENAI_API_KEY</code> in Hostinger Environment Variables.
            </p>
          </div>

          {/* Model Matrix */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                1. Creative Strategist Model
              </label>
              <select
                value={draft.strategistModel}
                onChange={(e) => setDraft({ ...draft, strategistModel: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-amber-500 focus:outline-none"
              >
                {TEXT_VISION_MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                2. Layout Composer Model
              </label>
              <select
                value={draft.composerModel}
                onChange={(e) => setDraft({ ...draft, composerModel: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-amber-500 focus:outline-none"
              >
                {TEXT_VISION_MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                3. Vision Critic & DNA Trainer
              </label>
              <select
                value={draft.visionModel}
                onChange={(e) => setDraft({ ...draft, visionModel: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-amber-500 focus:outline-none"
              >
                {TEXT_VISION_MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                4. Hero Visual Image Model
              </label>
              <select
                value={draft.imageModel}
                onChange={(e) => setDraft({ ...draft, imageModel: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-amber-500 focus:outline-none"
              >
                {IMAGE_MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                5. Semantic Memory Embedding Model
              </label>
              <select
                value={draft.embeddingModel}
                onChange={(e) => setDraft({ ...draft, embeddingModel: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-amber-500 focus:outline-none"
              >
                {EMBEDDING_MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Offline Demo Fallback Toggle */}
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 px-4 py-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-200">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                Allow Offline Heuristic Preview when no API key is set
              </div>
              <p className="text-[11px] text-zinc-500">
                Lets you test the 4-stage workflow & editable canvas immediately before adding an OpenAI key.
              </p>
            </div>
            <input
              type="checkbox"
              checked={allowOfflineDemo}
              onChange={(e) => onToggleOfflineDemo(e.target.checked)}
              className="h-4 w-4 accent-amber-500"
            />
          </label>

          {/* Hostinger Deployment Info */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-3.5 text-xs">
            <div className="flex items-center gap-2 text-zinc-400">
              <Database className="h-4 w-4 text-sky-400" />
              <div>
                <div className="font-medium text-zinc-200">Database Adapter</div>
                <div className="text-[11px]">
                  {storageInfo.database === 'mysql'
                    ? 'Hostinger MySQL Active'
                    : 'Local JSON (set MYSQL_URL for MySQL)'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-zinc-400">
              <Server className="h-4 w-4 text-purple-400" />
              <div>
                <div className="font-medium text-zinc-200">Asset Storage</div>
                <div className="text-[11px]">
                  {storageInfo.objectStorage === 's3_r2'
                    ? 'Cloudflare R2 / S3 Active'
                    : 'Local Public (set S3_BUCKET for R2/S3)'}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-zinc-800 px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-xl border border-zinc-800 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-900"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400"
          >
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
}
