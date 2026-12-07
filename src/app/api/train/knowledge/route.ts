import { NextResponse } from 'next/server';
import { upsertRecord } from '@/lib/db';
import { createOpenAIClientFromRequest } from '@/lib/openai-client';
import type { DesignKnowledgeItem, KnowledgeCategory } from '@/lib/types';
import { createEmbeddingSafe } from '@/lib/vector';

export async function POST(request: Request) {
  try {
    const { client, config } = createOpenAIClientFromRequest(request);
    const body = await request.json();

    const title = String(body.title || '').trim();
    const content = String(body.content || '').trim();
    const category = (body.category || 'hierarchy_grid') as KnowledgeCategory;
    const platformTags = Array.isArray(body.platformTags)
      ? body.platformTags.map(String)
      : ['instagram_portrait', 'instagram_square', 'story_reels', 'linkedin_carousel'];
    const priority = Math.max(1, Math.min(10, Number(body.priority || 8)));

    if (!title || !content) {
      return NextResponse.json({ error: 'Title and rule content are required.' }, { status: 400 });
    }

    const embedding = await createEmbeddingSafe(
      client,
      `${title}\nCategory: ${category}\n${content}\nPlatforms: ${platformTags.join(', ')}`,
      config.embeddingModel
    );

    const item: DesignKnowledgeItem = {
      id: body.id || `dk_${Date.now()}`,
      title,
      category,
      content,
      platformTags,
      priority,
      embedding,
      createdAt: new Date().toISOString(),
    };

    await upsertRecord('knowledge', item);

    return NextResponse.json({
      ok: true,
      item,
      embeddedWithOpenAI: Boolean(embedding),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to train design knowledge';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
