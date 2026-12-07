import { NextResponse } from 'next/server';
import { zodTextFormat } from 'openai/helpers/zod';
import { upsertRecord } from '@/lib/db';
import { createOpenAIClientFromRequest } from '@/lib/openai-client';
import { PreferenceRuleExtractionSchema } from '@/lib/schemas';
import type { DesignSlide, LearnedPreferenceRule } from '@/lib/types';

function summarizeSlideDiffs(original: DesignSlide[] | null, edited: DesignSlide[]): string {
  if (!original || original.length === 0) {
    const first = edited[0];
    if (!first) return 'Approved final slide composition.';
    const fontsUsed = Array.from(new Set(first.layers.map((l) => l.fontFamily))).join(', ');
    return `Human-approved final composition using background ${first.backgroundColor}, ${first.layers.length} layers, and fonts: ${fontsUsed}.`;
  }

  const diffs: string[] = [];
  const origSlide = original[0];
  const editSlide = edited[0];
  if (!origSlide || !editSlide) return 'Modified slide layout.';

  if (origSlide.backgroundColor !== editSlide.backgroundColor) {
    diffs.push(`Changed background color from ${origSlide.backgroundColor} to ${editSlide.backgroundColor}.`);
  }

  for (const newLayer of editSlide.layers) {
    const oldLayer = origSlide.layers.find((l) => l.id === newLayer.id);
    if (!oldLayer) {
      diffs.push(`Added new ${newLayer.type} layer "${newLayer.name}" at (${newLayer.x}, ${newLayer.y}).`);
      continue;
    }
    if (oldLayer.fontFamily !== newLayer.fontFamily) {
      diffs.push(`Swapped font on "${newLayer.name}" from ${oldLayer.fontFamily} to ${newLayer.fontFamily}.`);
    }
    if (Math.abs(oldLayer.fontSize - newLayer.fontSize) >= 4) {
      diffs.push(`Adjusted fontSize on "${newLayer.name}" from ${oldLayer.fontSize}px to ${newLayer.fontSize}px.`);
    }
    if (Math.abs(oldLayer.x - newLayer.x) >= 12 || Math.abs(oldLayer.y - newLayer.y) >= 12) {
      diffs.push(
        `Repositioned "${newLayer.name}" from (${oldLayer.x}, ${oldLayer.y}) to (${newLayer.x}, ${newLayer.y}).`
      );
    }
    if (oldLayer.color !== newLayer.color) {
      diffs.push(`Changed text color on "${newLayer.name}" from ${oldLayer.color} to ${newLayer.color}.`);
    }
  }

  return diffs.length > 0 ? diffs.join(' ') : 'Approved layout balance and typography proportions.';
}

export async function POST(request: Request) {
  try {
    const { client, config } = createOpenAIClientFromRequest(request);
    const body = await request.json();

    const brandName = String(body.brandName || 'Global Studio Default').trim();
    const originalSlides = (body.originalSlides || null) as DesignSlide[] | null;
    const editedSlides = (body.editedSlides || []) as DesignSlide[];
    const designerNote = String(body.designerNote || '').trim();

    const diffText = summarizeSlideDiffs(originalSlides, editedSlides);

    let summaryRule = designerNote
      ? `${designerNote} (${diffText})`
      : `Apply human layout adjustments for ${brandName}: ${diffText}`;
    let sourceDiffSummary = diffText;

    if (client) {
      const response = await client.responses.parse({
        model: config.composerModel,
        input: [
          {
            role: 'system',
            content:
              'You distill human graphic designer canvas edits into one concise, reusable art-direction preference rule that future AI layout runs must obey.',
          },
          {
            role: 'user',
            content: `Brand: ${brandName}\nObserved Canvas Edits: ${diffText}\n${
              designerNote ? `Explicit Designer Note: ${designerNote}` : ''
            }`,
          },
        ],
        text: {
          format: zodTextFormat(PreferenceRuleExtractionSchema, 'preference_rule'),
        },
      });
      if (response.output_parsed) {
        summaryRule = response.output_parsed.summaryRule;
        sourceDiffSummary = response.output_parsed.sourceDiffSummary;
      }
    }

    const item: LearnedPreferenceRule = {
      id: `pref_${Date.now()}`,
      brandName,
      summaryRule,
      sourceDiffSummary,
      createdAt: new Date().toISOString(),
    };

    await upsertRecord('preferences', item);

    return NextResponse.json({
      ok: true,
      item,
      distilledWithOpenAI: Boolean(client),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Preference learning failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
