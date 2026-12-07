import { NextResponse } from 'next/server';
import { zodTextFormat } from 'openai/helpers/zod';
import { upsertRecord } from '@/lib/db';
import { toOpenAIVisionImageUrl } from '@/lib/image-utils';
import { createOpenAIClientFromRequest } from '@/lib/openai-client';
import { FontUsageProfileSchema } from '@/lib/schemas';
import { buildOfflineFontProfile } from '@/lib/studio-fallback';
import type { FontTrainingItem, FontUsageProfile } from '@/lib/types';
import { createEmbeddingSafe } from '@/lib/vector';

export async function POST(request: Request) {
  try {
    const { client, config } = createOpenAIClientFromRequest(request);
    const body = await request.json();

    const family = String(body.family || '').trim();
    const source = (body.source === 'upload' ? 'upload' : 'google') as 'google' | 'upload';
    const fontUrl = body.fontUrl ? String(body.fontUrl) : null;
    const specimenDataUrl = body.specimenDataUrl ? String(body.specimenDataUrl) : null;
    const manualNotes = String(body.manualNotes || '').trim();
    const weights = Array.isArray(body.weights)
      ? body.weights.map(Number).filter((n: number) => Number.isFinite(n))
      : [400, 600, 700];
    const allowOfflineDemo = Boolean(body.allowOfflineDemo);

    if (!family) {
      return NextResponse.json({ error: 'Font family name is required.' }, { status: 400 });
    }

    if (!client && !allowOfflineDemo) {
      return NextResponse.json(
        {
          error:
            'OpenAI API key is required for Vision Typography Specimen training. Add your key in Studio Settings or enable Offline Demo mode.',
        },
        { status: 401 }
      );
    }

    let profile: FontUsageProfile;
    let analyzedWithVision = false;

    if (client) {
      const visionSpecimen = await toOpenAIVisionImageUrl(specimenDataUrl);
      const userContent: Array<
        | { type: 'input_text'; text: string }
        | { type: 'input_image'; image_url: string; detail: 'high' }
      > = [
        {
          type: 'input_text',
          text: `Analyze typeface "${family}" (available weights: ${weights.join(', ')}). ${
            manualNotes ? `Designer brand usage notes: ${manualNotes}` : ''
          } Inspect its letterform anatomy, stroke contrast, x-height, uppercase tracking legibility, ideal line-height/kerning rules, and best pairing strategy for social media graphics.`,
        },
      ];

      if (visionSpecimen) {
        userContent.push({
          type: 'input_image',
          image_url: visionSpecimen,
          detail: 'high',
        });
      }

      const response = await client.responses.parse({
        model: config.visionModel,
        input: [
          {
            role: 'system',
            content:
              'You are a Master Typographer and Brand Art Director. Inspect the rendered font specimen sheet (if attached) and font metadata to create strict, actionable typography usage guardrails for social media design automation.',
          },
          {
            role: 'user',
            content: userContent,
          },
        ],
        text: {
          format: zodTextFormat(FontUsageProfileSchema, 'font_usage_profile'),
        },
      });

      if (!response.output_parsed) {
        throw new Error('OpenAI did not return a parsed FontUsageProfile.');
      }
      profile = response.output_parsed;
      analyzedWithVision = Boolean(visionSpecimen);
    } else {
      profile = buildOfflineFontProfile(family);
    }

    const embedDoc = [
      family,
      profile.classification,
      profile.vibeTags.join(' '),
      profile.primaryRoles.join(' '),
      profile.pairingRule,
      manualNotes,
    ].join('\n');

    const embedding = await createEmbeddingSafe(client, embedDoc, config.embeddingModel);

    const item: FontTrainingItem = {
      id: `font_${family.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now().toString().slice(-4)}`,
      family,
      source,
      fontUrl,
      specimenDataUrl,
      weights,
      profile,
      embedding,
      createdAt: new Date().toISOString(),
    };

    await upsertRecord('fonts', item);

    return NextResponse.json({
      ok: true,
      item,
      analyzedWithVision,
      embeddedWithOpenAI: Boolean(embedding),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Font training failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
