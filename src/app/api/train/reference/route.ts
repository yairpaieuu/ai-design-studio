import { NextResponse } from 'next/server';
import { zodTextFormat } from 'openai/helpers/zod';
import { upsertRecord } from '@/lib/db';
import { toOpenAIVisionImageUrl } from '@/lib/image-utils';
import { createOpenAIClientFromRequest } from '@/lib/openai-client';
import { DesignDNASchema } from '@/lib/schemas';
import { buildOfflineReferenceDNA } from '@/lib/studio-fallback';
import type { DesignDNA, SocialFormatId, VisualReferenceItem } from '@/lib/types';
import { createEmbeddingSafe } from '@/lib/vector';

export async function POST(request: Request) {
  try {
    const { client, config } = createOpenAIClientFromRequest(request);
    const body = await request.json();

    const title = String(body.title || 'Reference Graphic').trim();
    const imageUrl = String(body.imageUrl || '').trim();
    const platformFormat = (body.platformFormat || 'instagram_portrait') as SocialFormatId;
    const tags = Array.isArray(body.tags)
      ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
      : [];
    const allowOfflineDemo = Boolean(body.allowOfflineDemo);

    if (!imageUrl) {
      return NextResponse.json({ error: 'Reference image URL is required.' }, { status: 400 });
    }

    if (!client && !allowOfflineDemo) {
      return NextResponse.json(
        {
          error:
            'OpenAI API key is required for live Vision Design DNA extraction. Add your key in Studio Settings or enable Offline Demo mode.',
        },
        { status: 401 }
      );
    }

    let dna: DesignDNA;
    let analyzedWithVision = false;

    if (client) {
      const visionUrl = await toOpenAIVisionImageUrl(body.visionDataUrl || imageUrl);
      if (!visionUrl) {
        return NextResponse.json(
          { error: 'Please upload a PNG, JPG, or WebP reference image for OpenAI Vision extraction.' },
          { status: 400 }
        );
      }

      const response = await client.responses.parse({
        model: config.visionModel,
        input: [
          {
            role: 'system',
            content:
              'You are a world-class Social Media Creative Director & Design Systems Architect. Reverse-engineer the uploaded social media graphic into precise, reusable Design DNA: layout archetype, grid structure, normalized bounding-box zones (0.0-1.0), exact 6-digit hex color story, typography recipe, and why the visual hierarchy works.',
          },
          {
            role: 'user',
            content: [
              {
                type: 'input_text',
                text: `Extract complete Design DNA for "${title}" (Target format: ${platformFormat}, Tags: ${tags.join(', ') || 'social design'}).`,
              },
              {
                type: 'input_image',
                image_url: visionUrl,
                detail: 'high',
              },
            ],
          },
        ],
        text: {
          format: zodTextFormat(DesignDNASchema, 'design_dna'),
        },
      });

      if (!response.output_parsed) {
        throw new Error('OpenAI Vision did not return a parsed DesignDNA object.');
      }
      dna = response.output_parsed;
      analyzedWithVision = true;
    } else {
      dna = buildOfflineReferenceDNA();
    }

    const searchableSummary = [
      title,
      tags.join(' '),
      dna.compositionArchetype,
      dna.mood,
      dna.headlineStyle,
      dna.supportingStyle,
      dna.visualMedium,
      dna.whyItWorks,
    ].join('\n');

    const embedding = await createEmbeddingSafe(client, searchableSummary, config.embeddingModel);

    const item: VisualReferenceItem = {
      id: `ref_${Date.now()}`,
      title,
      imageUrl,
      platformFormat,
      tags,
      dna,
      embedding,
      createdAt: new Date().toISOString(),
    };

    await upsertRecord('references', item);

    return NextResponse.json({
      ok: true,
      item,
      analyzedWithVision,
      embeddedWithOpenAI: Boolean(embedding),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Reference Vision training failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
