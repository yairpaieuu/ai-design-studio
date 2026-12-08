import { NextResponse } from 'next/server';
import { zodTextFormat } from 'openai/helpers/zod';
import { getStudioSnapshot } from '@/lib/db';
import { sanitizeSlideForFormat, toOpenAIVisionImageUrl } from '@/lib/image-utils';
import { createOpenAIClientFromRequest } from '@/lib/openai-client';
import { CritiqueResponseSchema } from '@/lib/schemas';
import { buildOfflineCritique } from '@/lib/studio-fallback';
import { type DesignSlide, SOCIAL_FORMATS, type SocialFormatId } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const { client, config } = createOpenAIClientFromRequest(request);
    const body = await request.json();

    const slide = body.slide as DesignSlide | undefined;
    const renderedPngDataUrl = String(body.renderedPngDataUrl || '').trim();
    const formatId = (body.format || 'instagram_portrait') as SocialFormatId;
    const formatSpec = SOCIAL_FORMATS[formatId] || SOCIAL_FORMATS.instagram_portrait;
    const allowOfflineDemo = Boolean(body.allowOfflineDemo);

    if (!slide) {
      return NextResponse.json({ error: 'Current slide JSON is required.' }, { status: 400 });
    }

    if (!client && !allowOfflineDemo) {
      return NextResponse.json(
        {
          error:
            'Connect your OpenAI API key in Studio Settings to run live GPT-6 Vision Critique on the rendered canvas PNG, or enable Offline Demo Mode.',
        },
        { status: 401 }
      );
    }

    if (!client) {
      const report = buildOfflineCritique(slide, formatSpec);
      return NextResponse.json({
        ok: true,
        mode: 'offline_demo',
        report,
      });
    }

    const visionUrl = await toOpenAIVisionImageUrl(renderedPngDataUrl);
    if (!visionUrl) {
      return NextResponse.json(
        { error: 'Valid browser-rendered PNG snapshot is required for Vision inspection.' },
        { status: 400 }
      );
    }

    const snapshot = await getStudioSnapshot();
    const fontProfilesUsed = snapshot.fonts.filter((f) =>
      slide.layers.some((l) => l.fontFamily === f.family)
    );

    const response = await client.responses.parse({
      model: config.visionModel,
      input: [
        {
          role: 'system',
          content: `You are a ruthless, tasteful Senior Creative Director inspecting a rendered social media graphic PNG alongside its editable Scene-Graph JSON.
Inspect the ACTUAL rendered pixels in the PNG for:
1. Any text overlap, clipping, awkward line wraps, or collision with shapes/badges/product imagery.
2. Burmese & bilingual typography craft: check that Burmese upper/lower marks and stacked forms are NOT clipped (lineHeight >= 1.32, letterSpacing = 0) and that Burmese/English optical weights feel unified.
3. Purposeful effects: flag any gratuitous outer glows, luminous number halos, or competing focal points that distract from the main message.
4. Contrast & legibility (WCAG >= 4.5:1): if text sits over busy background areas without a strong enough scrim or card, add or darken a directional scrim layer or fix text color.
5. Platform UI Safe-Zone violations for ${formatSpec.label} (${formatSpec.width}x${formatSpec.height}): safeZone top=${formatSpec.safeZone.top}px, bottom=${formatSpec.safeZone.bottom}px, left=${formatSpec.safeZone.left}px, right=${formatSpec.safeZone.right}px.
6. Typography harmony against the studio's trained FontUsageProfiles.
Return an honest 1-10 score breakdown, specific actionable critique bullets, and a \`patchedSlide\` JSON that fixes every visual flaw while preserving existing image URLs and layer IDs.`,
        },
        {
          role: 'user',
          content: [
            {
              type: 'input_text',
              text: `CURRENT SLIDE SCENE-GRAPH JSON:
${JSON.stringify(slide, null, 2)}

TRAINED FONT PROFILES USED ON THIS SLIDE:
${JSON.stringify(fontProfilesUsed.map((f) => ({ family: f.family, profile: f.profile })))}`,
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
        format: zodTextFormat(CritiqueResponseSchema, 'senior_design_critique'),
      },
    });

    if (!response.output_parsed) {
      throw new Error('OpenAI Vision Critic did not return a parsed report.');
    }

    const parsed = response.output_parsed;
    const sanitizedPatch = sanitizeSlideForFormat(
      {
        ...parsed.patchedSlide,
        backgroundImageUrl:
          parsed.patchedSlide.backgroundImageUrl || slide.backgroundImageUrl || '',
      },
      formatSpec
    );

    return NextResponse.json({
      ok: true,
      mode: 'openai_live',
      report: {
        ...parsed,
        patchedSlide: sanitizedPatch,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Vision critique failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
