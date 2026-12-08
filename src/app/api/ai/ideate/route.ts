import { NextResponse } from 'next/server';
import { zodTextFormat } from 'openai/helpers/zod';
import { getStudioSnapshot } from '@/lib/db';
import { createOpenAIClientFromRequest } from '@/lib/openai-client';
import { IdeationResponseSchema } from '@/lib/schemas';
import { buildOfflineConceptPitches } from '@/lib/studio-fallback';
import { SOCIAL_FORMATS, type SocialFormatId } from '@/lib/types';
import { createEmbeddingSafe, rankItemsByRelevance } from '@/lib/vector';

export async function POST(request: Request) {
  try {
    const { client, config } = createOpenAIClientFromRequest(request);
    const body = await request.json();

    const brandName = String(body.brandName || 'Studio Brand').trim();
    const headline = String(body.headline || '').trim();
    const content = String(body.content || body.brief || '').trim();
    const brief = headline ? `Headline: ${headline}\nContent: ${content}` : content;
    const targetAudience = String(body.targetAudience || 'Modern social media audience').trim();
    const tone = String(body.tone || 'Bold, editorial, clear').trim();
    // Canvas is strictly locked to 1:1 Universal Square (1080x1080)
    const formatId = 'instagram_square' as SocialFormatId;
    const formatSpec = SOCIAL_FORMATS.instagram_square;
    const slideCount = 1;
    const allowOfflineDemo = Boolean(body.allowOfflineDemo);

    if (!content && !headline) {
      return NextResponse.json({ error: 'Please enter a headline or content first.' }, { status: 400 });
    }

    if (!client && !allowOfflineDemo) {
      return NextResponse.json(
        {
          error:
            'Connect your OpenAI API key in Studio Settings to run live GPT-6 Creative Ideation, or toggle Offline Demo Mode.',
        },
        { status: 401 }
      );
    }

    const snapshot = await getStudioSnapshot();
    const queryText = `${brandName} ${brief} ${targetAudience} ${tone} ${formatId}`;
    const queryEmbedding = await createEmbeddingSafe(client, queryText, config.embeddingModel);

    // Retrieve top relevant items from all 4 trained pillars
    const topKnowledge = rankItemsByRelevance(
      snapshot.knowledge,
      queryText,
      queryEmbedding,
      (k) => k.embedding,
      (k) => `${k.title} ${k.category} ${k.content} ${k.platformTags.join(' ')}`,
      (k) => (k.platformTags.includes(formatId) ? 0.15 : 0) + k.priority * 0.02,
      4
    );

    const topReferences = rankItemsByRelevance(
      snapshot.references,
      queryText,
      queryEmbedding,
      (r) => r.embedding,
      (r) => `${r.title} ${r.tags.join(' ')} ${r.dna.mood} ${r.dna.compositionArchetype} ${r.dna.whyItWorks}`,
      (r) => (r.platformFormat === formatId ? 0.14 : 0),
      3
    );

    const topIdeas = rankItemsByRelevance(
      snapshot.ideas,
      queryText,
      queryEmbedding,
      (i) => i.embedding,
      (i) => `${i.title} ${i.archetype} ${i.hookFormula} ${i.visualDirection} ${i.exampleHeadline}`,
      (i) => (i.isWinner ? 0.12 : 0) + (i.bestForPlatforms.includes(formatId) ? 0.1 : 0),
      3
    );

    const topFonts = rankItemsByRelevance(
      snapshot.fonts,
      `${tone} ${brief}`,
      queryEmbedding,
      (f) => f.embedding,
      (f) => `${f.family} ${f.profile.classification} ${f.profile.vibeTags.join(' ')} ${f.profile.pairingRule}`,
      () => 0.05,
      6
    );

    const relevantPreferences = snapshot.preferences
      .filter(
        (p) =>
          p.brandName.toLowerCase() === brandName.toLowerCase() ||
          p.brandName === 'Global Studio Default'
      )
      .slice(0, 4);

    const retrievalContext = {
      usedKnowledge: topKnowledge.map((k) => ({ id: k.id, title: k.title, category: k.category })),
      usedReferences: topReferences.map((r) => ({
        id: r.id,
        title: r.title,
        archetype: r.dna.compositionArchetype,
      })),
      usedFonts: topFonts.map((f) => ({
        id: f.id,
        family: f.family,
        classification: f.profile.classification,
      })),
      usedIdeas: topIdeas.map((i) => ({ id: i.id, title: i.title, archetype: i.archetype })),
      usedPreferences: relevantPreferences.map((p) => p.summaryRule),
    };

    if (!client) {
      const offline = buildOfflineConceptPitches({
        brandName,
        headline,
        brief: content,
        tone,
        formatSpec,
        fonts: snapshot.fonts,
        slideCount,
      });
      return NextResponse.json({
        ok: true,
        mode: 'offline_demo',
        ...offline,
        retrievalContext,
      });
    }

    const allowedFontFamilies = snapshot.fonts.map((f) => f.family);

    const systemPrompt = `You are a Human-Like Senior Creative Director & Social Media Graphic Designer (fluent in both English and Burmese commercial social design).
You draw strictly upon the studio's trained Design Knowledge, Visual Reference Swipe File, Trained Font Usage Profiles, Idea Vault, and Learned Brand Preferences.

CRITICAL RULES:
1. Pitch exactly 3 genuinely distinct, scroll-stopping creative directions suited to the brief (do NOT force every brief into dark mode or headline-only minimalism; support both clean headline-only covers AND well-grouped information-rich/dense promotional layouts when the brief calls for it).
2. Choose \`headlineFont\` and \`bodyFont\` ONLY from this exact trained Font Registry list: ${JSON.stringify(allowedFontFamilies)}. If the brief or copy is in Burmese (Myanmar Unicode), prefer \`Noto Sans Myanmar\` or \`Noto Serif Myanmar\` and match English companion weights optically.
3. Preserve exact user-supplied headlines, numbers, or Burmese phrases without silently rewriting them. Never invent unverified prices, DPI, battery specs, warranty, or health claims.
4. Establish ONE clear entry point (headline, offer, or product) and omit gratuitous outer glows or luminous halos around numbered badges.
5. For \`slideOutline\`, provide exactly ${slideCount} item(s) representing the headline arc across slide(s).
6. In \`negativeSpaceImagePrompt\`, describe a clean, art-directed photographic or illustrative background scene with authentic product/material texture and explicit calm negative copy-space reserved where typography will sit, and explicitly specify ZERO text, letters, logos, or UI elements inside the image.`;

    const userPrompt = `CAMPAIGN BRIEF (FIXED 1:1 SQUARE 1080x1080):
- Brand: ${brandName}
- User-Supplied Headline (MUST PRESERVE EXACTLY if provided): ${headline || '(Craft a punchy headline based on Content)'}
- User-Supplied Content / Body: ${content || '(Derive supporting copy from Headline)'}
- Target Audience: ${targetAudience}
- Desired Tone: ${tone}
- Social Format: ${formatSpec.label} (${formatSpec.width}x${formatSpec.height}, Safe Zone: ${formatSpec.safeZone.note})
- Slide Count: 1 (Fixed 1:1 Square)

TRAINED DESIGN KNOWLEDGE RULES:
${topKnowledge.map((k) => `- [${k.title}]: ${k.content}`).join('\n')}

RETRIEVED VISUAL REFERENCE DNAs:
${topReferences
  .map(
    (r) =>
      `- "${r.title}" (${r.dna.compositionArchetype}): Mood=${r.dna.mood}, Palette=[bg:${r.dna.backgroundHex}, text:${r.dna.primaryTextHex}, accent:${r.dna.accentHex}], Why=${r.dna.whyItWorks}`
  )
  .join('\n')}

TRAINED FONT REGISTRY PROFILES:
${topFonts
  .map(
    (f) =>
      `- "${f.family}" (${f.profile.classification}): Vibes=[${f.profile.vibeTags.join(', ')}], Roles=[${f.profile.primaryRoles.join(', ')}], Pairing=${f.profile.pairingRule} | Avoid=${f.profile.avoidRule}`
  )
  .join('\n')}

IDEA VAULT ARCHETYPES:
${topIdeas.map((i) => `- "${i.title}" (${i.archetype}): Formula="${i.hookFormula}" | Visual="${i.visualDirection}"`).join('\n')}

LEARNED HUMAN PREFERENCE RULES:
${relevantPreferences.map((p) => `- ${p.summaryRule}`).join('\n')}`;

    const response = await client.responses.parse({
      model: config.strategistModel,
      input: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      text: {
        format: zodTextFormat(IdeationResponseSchema, 'creative_ideation'),
      },
    });

    if (!response.output_parsed) {
      throw new Error('OpenAI Strategist did not return parsed creative concepts.');
    }

    return NextResponse.json({
      ok: true,
      mode: 'openai_live',
      ...response.output_parsed,
      retrievalContext,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Creative ideation failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
