import { NextResponse } from 'next/server';
import { upsertRecord } from '@/lib/db';
import { createOpenAIClientFromRequest } from '@/lib/openai-client';
import type { IdeaVaultItem, SocialFormatId } from '@/lib/types';
import { createEmbeddingSafe } from '@/lib/vector';

export async function POST(request: Request) {
  try {
    const { client, config } = createOpenAIClientFromRequest(request);
    const body = await request.json();

    const title = String(body.title || '').trim();
    const archetype = String(body.archetype || 'custom_hook_archetype').trim();
    const hookFormula = String(body.hookFormula || '').trim();
    const copyStructure = String(body.copyStructure || '').trim();
    const visualDirection = String(body.visualDirection || '').trim();
    const exampleHeadline = String(body.exampleHeadline || '').trim();
    const performanceScore = Math.max(1, Math.min(10, Number(body.performanceScore || 8.8)));
    const isWinner = Boolean(body.isWinner ?? true);
    const bestForPlatforms = (
      Array.isArray(body.bestForPlatforms) && body.bestForPlatforms.length > 0
        ? body.bestForPlatforms
        : ['instagram_portrait', 'instagram_square', 'story_reels', 'linkedin_carousel']
    ) as SocialFormatId[];

    if (!title || !hookFormula) {
      return NextResponse.json(
        { error: 'Idea title and hook formula are required.' },
        { status: 400 }
      );
    }

    const searchableText = [
      title,
      archetype,
      hookFormula,
      copyStructure,
      visualDirection,
      exampleHeadline,
    ].join('\n');

    const embedding = await createEmbeddingSafe(client, searchableText, config.embeddingModel);

    const item: IdeaVaultItem = {
      id: body.id || `idea_${Date.now()}`,
      title,
      archetype,
      hookFormula,
      copyStructure,
      visualDirection,
      bestForPlatforms,
      exampleHeadline,
      performanceScore,
      isWinner,
      embedding,
      createdAt: new Date().toISOString(),
    };

    await upsertRecord('ideas', item);

    return NextResponse.json({
      ok: true,
      item,
      embeddedWithOpenAI: Boolean(embedding),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to train idea archetype';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
