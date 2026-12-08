import { NextResponse } from 'next/server';
import { zodTextFormat } from 'openai/helpers/zod';
import { getStudioSnapshot } from '@/lib/db';
import { sanitizeSlideForFormat, toOpenAIVisionImageUrl } from '@/lib/image-utils';
import { createOpenAIClientFromRequest } from '@/lib/openai-client';
import { ComposeSlidesResponseSchema } from '@/lib/schemas';
import { buildOfflineComposedSlides } from '@/lib/studio-fallback';
import {
  type CreativeConceptPitch,
  SOCIAL_FORMATS,
  type SocialFormatId,
} from '@/lib/types';
import { rankItemsByRelevance } from '@/lib/vector';

export async function POST(request: Request) {
  try {
    const { client, config } = createOpenAIClientFromRequest(request);
    const body = await request.json();

    const concept = body.concept as CreativeConceptPitch | undefined;
    const brandName = String(body.brandName || 'Studio Brand').trim();
    // Strictly locked to 1:1 Universal Square (1080x1080)
    const formatId = 'instagram_square' as SocialFormatId;
    const formatSpec = SOCIAL_FORMATS.instagram_square;
    const heroImageUrl = String(body.heroImageUrl || '').trim();
    const uploadedProductUrl = String(body.uploadedProductUrl || '').trim();
    const selectedLogoUrl = String(body.selectedLogoUrl || '').trim();
    const slideCount = 1;
    const allowOfflineDemo = Boolean(body.allowOfflineDemo);

    if (!concept) {
      return NextResponse.json({ error: 'Selected creative concept is required.' }, { status: 400 });
    }

    if (!client && !allowOfflineDemo) {
      return NextResponse.json(
        {
          error:
            'Connect your OpenAI API key in Studio Settings for live GPT-6 Layout Composition, or enable Offline Demo Mode.',
        },
        { status: 401 }
      );
    }

    if (!client) {
      const slides = buildOfflineComposedSlides({
        concept,
        formatSpec,
        heroImageUrl,
        uploadedProductUrl,
        selectedLogoUrl,
        slideCount,
      }).map((s) => sanitizeSlideForFormat(s, formatSpec));

      return NextResponse.json({
        ok: true,
        mode: 'offline_demo',
        artDirectionSummary:
          'Composed editable layered layout using trained font metrics and platform safe-zone margins.',
        slides,
      });
    }

    const snapshot = await getStudioSnapshot();

    const headlineFontRecord = snapshot.fonts.find((f) => f.family === concept.headlineFont);
    const bodyFontRecord = snapshot.fonts.find((f) => f.family === concept.bodyFont);
    const allowedFamilies = snapshot.fonts.map((f) => f.family);

    const topReferences = rankItemsByRelevance(
      snapshot.references,
      `${concept.archetypeUsed} ${concept.conceptName} ${concept.layoutNotes}`,
      null,
      (r) => r.embedding,
      (r) => `${r.title} ${r.dna.compositionArchetype} ${r.dna.mood} ${r.tags.join(' ')}`,
      (r) => (r.platformFormat === formatId ? 0.2 : 0),
      2
    );

    const relevantPreferences = snapshot.preferences
      .filter(
        (p) =>
          p.brandName.toLowerCase() === brandName.toLowerCase() ||
          p.brandName === 'Global Studio Default'
      )
      .slice(0, 4);

    const userContent: Array<
      | { type: 'input_text'; text: string }
      | { type: 'input_image'; image_url: string; detail: 'low' | 'high' }
    > = [
      {
        type: 'input_text',
        text: `COMPOSE ${slideCount} EDITABLE LAYERED SOCIAL MEDIA SLIDE(S):

CANVAS SPECIFICATION:
- Format: ${formatSpec.label}
- Exact Pixel Width: ${formatSpec.width}
- Exact Pixel Height: ${formatSpec.height}
- Safe Zone Margins (px): top=${formatSpec.safeZone.top}, bottom=${formatSpec.safeZone.bottom}, left=${formatSpec.safeZone.left}, right=${formatSpec.safeZone.right} (${formatSpec.safeZone.note})
- Usable Safe Content X Range: ${formatSpec.safeZone.left} .. ${formatSpec.width - formatSpec.safeZone.right}
- Usable Safe Content Y Range: ${formatSpec.safeZone.top} .. ${formatSpec.height - formatSpec.safeZone.bottom}

APPROVED CONCEPT & COPY:
- Concept: ${concept.conceptName} (${concept.archetypeUsed})
- Eyebrow: "${concept.eyebrowText}"
- Primary Headline: "${concept.headlineText}"
- Subheadline: "${concept.subheadlineText}"
- CTA Button Pill: "${concept.ctaText}"
- Multi-Slide Outline (${slideCount} slides): ${JSON.stringify(concept.slideOutline)}
- Palette: ${JSON.stringify(concept.palette)}
- Layout Plan: ${concept.layoutNotes}

ASSETS AVAILABLE:
- Background Hero Image URL: "${heroImageUrl}" ${
          heroImageUrl
            ? '(Set slide.backgroundImageUrl to this exact string AND include a smooth directional contrast `scrim` layer at zIndex 1 under your text zone so text contrast >= 4.5:1!)'
            : '(No background photo; set slide.backgroundImageUrl to "" and craft rich architectural `shape` cards/accents so the composition feels human-designed and editorial!)'
        }
- Uploaded Brand/Product Asset URL: "${uploadedProductUrl}" ${
          uploadedProductUrl
            ? '(Include an `image` layer with imageUrl set to this exact string and objectFit="contain"!)'
            : ''
        }
- Selected Brand Logo URL: "${selectedLogoUrl}" ${
          selectedLogoUrl
            ? '(MUST include a clean `image` layer at zIndex 18 with imageUrl set to this exact string, objectFit="contain", e.g., top-right or top-left inside safe margins, width ~200px, height ~64px, without overlapping any headline or badge!)'
            : ''
        }

TRAINED FONT USAGE PROFILES TO OBEY:
- Allowed Font Families: ${JSON.stringify(allowedFamilies)}
- Headline Font "${concept.headlineFont}": ${
          headlineFontRecord ? JSON.stringify(headlineFontRecord.profile) : 'Display headline font'
        }
- Body Font "${concept.bodyFont}": ${
          bodyFontRecord ? JSON.stringify(bodyFontRecord.profile) : 'Clean supporting font'
        }

RETRIEVED REFERENCE DESIGN DNAs:
${topReferences.map((r) => `- "${r.title}": ${JSON.stringify(r.dna)}`).join('\n')}

LEARNED HUMAN PREFERENCE RULES:
${relevantPreferences.map((p) => `- ${p.summaryRule}`).join('\n')}

COMPOSITION CRAFT REQUIREMENTS:
1. Every text/badge layer MUST sit cleanly inside the Safe Content X and Y Range with zero overlapping text bounding boxes and zero text-to-product collisions.
2. Size hierarchy on ${formatSpec.width}px canvas: Eyebrow badge fontSize 20-24px (type="badge", borderRadius=999, paddingX=28, paddingY=15), Primary Headline fontSize 72-104px (type="text"), Subheadline fontSize 31-38px, CTA button fontSize 22-25px (type="badge", borderRadius=999).
3. BILINGUAL & BURMESE TYPOGRAPHY: If text contains Burmese script, use "Noto Sans Myanmar" or "Noto Serif Myanmar", set lineHeight >= 1.34 so upper/lower combining marks never clip, and set letterSpacing = 0.
4. NO GRATUITOUS GLOW: Keep badge/number shadows clean (shadowBlur = 0 or subtle contact shadow only); do not add neon outer glows around badges.
5. Calculate generous \`height\` for multi-line \`text\` layers (e.g., 220-320px for 2-3 line headline) so subsequent layers have clean vertical spacing below them and never collide!`,
      },
    ];

    // Attach multimodal few-shot visual references when raster images exist
    for (const ref of topReferences) {
      const visionRef = await toOpenAIVisionImageUrl(ref.imageUrl);
      if (visionRef) {
        userContent.push({
          type: 'input_image',
          image_url: visionRef,
          detail: 'low',
        });
      }
    }

    // Also let the Art Director see the generated hero background so it places text in the negative copy-space!
    const heroVision = await toOpenAIVisionImageUrl(heroImageUrl);
    if (heroVision) {
      userContent.push({
        type: 'input_text',
        text: 'Attached below is the generated Hero Background Asset—inspect where the calm negative copy-space sits and place your typography lockup + directional scrim there:',
      });
      userContent.push({
        type: 'input_image',
        image_url: heroVision,
        detail: 'low',
      });
    }

    const response = await client.responses.parse({
      model: config.composerModel,
      input: [
        {
          role: 'system',
          content:
            'You are a Master Graphic Designer & Layout Engine. Emit pixel-accurate, aesthetically balanced, editable social media canvas slides with impeccable typographic hierarchy, negative space, contrast scrims, and strict safe-zone compliance.',
        },
        {
          role: 'user',
          content: userContent,
        },
      ],
      text: {
        format: zodTextFormat(ComposeSlidesResponseSchema, 'compose_slides'),
      },
    });

    if (!response.output_parsed) {
      throw new Error('OpenAI Layout Composer did not return parsed slides.');
    }

    const sanitizedSlides = response.output_parsed.slides.map((s, idx) =>
      sanitizeSlideForFormat(
        {
          ...s,
          index: idx,
          backgroundImageUrl: heroImageUrl || s.backgroundImageUrl || '',
        },
        formatSpec
      )
    );

    return NextResponse.json({
      ok: true,
      mode: 'openai_live',
      artDirectionSummary: response.output_parsed.artDirectionSummary,
      slides: sanitizedSlides,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Layout composition failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
