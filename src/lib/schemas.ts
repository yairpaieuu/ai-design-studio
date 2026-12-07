import { z } from 'zod';

// All fields strictly required (no .optional()) for OpenAI Structured Outputs strict: true mode.

export const DesignDNAZoneSchema = z.object({
  role: z.enum([
    'eyebrow_badge',
    'primary_headline',
    'subheadline',
    'hero_visual',
    'cta_footer',
    'accent_stat',
  ]),
  xPct: z.number().describe('Normalized X top-left position from 0.0 to 1.0'),
  yPct: z.number().describe('Normalized Y top-left position from 0.0 to 1.0'),
  wPct: z.number().describe('Normalized width from 0.05 to 1.0'),
  hPct: z.number().describe('Normalized height from 0.04 to 1.0'),
  alignment: z.enum(['left', 'center', 'right']),
});

export const DesignDNASchema = z.object({
  compositionArchetype: z
    .string()
    .describe('Concise layout archetype name, e.g. editorial_top_serif_bottom_hero'),
  gridColumns: z.number().describe('Estimated underlying column grid, e.g. 4, 6, or 12'),
  marginPct: z.number().describe('Outer safe margin percentage of width, e.g. 7 or 8'),
  whitespaceRatio: z.number().describe('Ratio of calm negative space from 0.1 to 0.8'),
  zones: z.array(DesignDNAZoneSchema),
  backgroundHex: z.string().describe('Dominant canvas background 6-digit hex color like #F5F2EB'),
  primaryTextHex: z.string().describe('Headline text 6-digit hex color like #141413'),
  secondaryTextHex: z.string().describe('Subhead/body 6-digit hex color like #57534E'),
  accentHex: z.string().describe('Primary CTA or badge accent 6-digit hex color like #D95D39'),
  mood: z.string().describe('2-5 word aesthetic mood description'),
  headlineStyle: z.string().describe('Observed headline typography style, case, weight, leading'),
  supportingStyle: z.string().describe('Observed eyebrow/subhead/CTA typography treatment'),
  visualMedium: z.string().describe('Photography, 3D render, editorial collage, geometric minimal, etc.'),
  whyItWorks: z.string().describe('Senior art director explanation of why this composition succeeds'),
});

export const FontUsageProfileSchema = z.object({
  classification: z.enum([
    'editorial_serif',
    'geometric_sans',
    'grotesque_sans',
    'humanist_sans',
    'display_brutalist',
    'monospace',
  ]),
  vibeTags: z.array(z.string()).describe('4-6 emotional and brand personality adjectives'),
  strokeContrast: z.enum(['low', 'medium', 'high']),
  xHeight: z.enum(['compact', 'moderate', 'tall']),
  primaryRoles: z.array(
    z.enum(['headline', 'subhead', 'body', 'eyebrow_badge', 'numeric_stat'])
  ),
  idealHeadlineLineHeight: z.number().describe('Recommended display line-height multiplier, e.g. 0.96 to 1.12'),
  idealHeadlineTrackingEm: z.number().describe('Recommended display letter-spacing in em, e.g. -0.03 to 0.02'),
  idealBodyLineHeight: z.number().describe('Recommended body/subhead line-height, e.g. 1.35 to 1.55'),
  uppercaseSuitability: z.enum(['excellent', 'moderate', 'avoid']),
  pairingRule: z.string().describe('Actionable rule on what companion typeface contrasts best with this font'),
  avoidRule: z.string().describe('Typography anti-pattern to avoid with this typeface'),
});

export const CreativeConceptPitchSchema = z.object({
  id: z.string(),
  conceptName: z.string(),
  archetypeUsed: z.string(),
  rationale: z.string().describe('Why this angle will stop the scroll for the target audience'),
  eyebrowText: z.string().describe('Short 2-4 word category tag or badge text'),
  headlineText: z.string().describe('Punchy scroll-stopping headline (4-10 words max)'),
  subheadlineText: z.string().describe('Clear supporting value proposition (8-18 words)'),
  ctaText: z.string().describe('Crisp call-to-action pill text (2-5 words)'),
  slideOutline: z
    .array(z.string())
    .describe('For carousels: 1 concise headline/focus per slide; for single post: 1 item'),
  headlineFont: z.string().describe('Exact font family chosen from trained Font Registry'),
  bodyFont: z.string().describe('Exact companion font family chosen from trained Font Registry'),
  palette: z.object({
    backgroundHex: z.string(),
    backgroundGradientEndHex: z.string(),
    primaryTextHex: z.string(),
    secondaryTextHex: z.string(),
    accentHex: z.string(),
    surfaceHex: z.string(),
  }),
  negativeSpaceImagePrompt: z
    .string()
    .describe(
      'Art-directed GPT-Image prompt with explicit reserved calm negative copy-space and ZERO embedded text or letters'
    ),
  layoutNotes: z.string().describe('Grid structure, focal balance, and safe-zone plan'),
});

export const IdeationResponseSchema = z.object({
  strategistNote: z.string(),
  concepts: z.array(CreativeConceptPitchSchema),
});

export const CanvasLayerSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(['text', 'badge', 'shape', 'scrim', 'image']),
  x: z.number().describe('Pixel X coordinate within canvas width'),
  y: z.number().describe('Pixel Y coordinate within canvas height'),
  width: z.number().describe('Layer bounding width in pixels'),
  height: z.number().describe('Layer bounding height in pixels'),
  zIndex: z.number().describe('Stacking order from 1 (back) to 50 (front)'),
  opacity: z.number().describe('Opacity from 0.0 to 1.0'),
  rotation: z.number().describe('Rotation in degrees, usually 0'),
  text: z.string().describe('Text content for text/badge layers, or empty string "" for non-text'),
  fontFamily: z.string().describe('Exact trained font family name'),
  fontSize: z.number().describe('Font size in canvas pixels (e.g. 72-112 headline, 30-40 subhead, 22-26 badge)'),
  fontWeight: z.number().describe('Numeric CSS font weight: 400, 500, 600, 700, or 800'),
  lineHeight: z.number().describe('Line height multiplier, e.g. 0.98 to 1.45'),
  letterSpacing: z.number().describe('Letter spacing in em, e.g. -0.03 to 0.1'),
  textAlign: z.enum(['left', 'center', 'right']),
  textTransform: z.enum(['none', 'uppercase', 'lowercase']),
  color: z.string().describe('Text hex color e.g. #FFFFFF'),
  fill: z.string().describe('Fill hex color or rgba for shape/badge/scrim, or "transparent" for plain text'),
  fillGradientEnd: z.string().describe('End color for gradient scrim/shape, or "transparent"'),
  gradientDirection: z.enum(['none', 'vertical', 'horizontal', 'radial']),
  strokeColor: z.string().describe('Border hex color or "transparent"'),
  strokeWidth: z.number().describe('Border width in pixels, 0 if none'),
  borderRadius: z.number().describe('Corner radius in pixels, e.g. 999 for pill badge, 28 for card'),
  paddingX: z.number().describe('Horizontal inner padding for badge layers, e.g. 28'),
  paddingY: z.number().describe('Vertical inner padding for badge layers, e.g. 14'),
  shadowColor: z.string().describe('Drop shadow rgba color or "transparent"'),
  shadowBlur: z.number().describe('Drop shadow blur radius in pixels, 0 if none'),
  shadowOffsetY: z.number().describe('Drop shadow vertical offset in pixels'),
  imageUrl: z.string().describe('Image URL/path for image layers, or "" otherwise'),
  objectFit: z.enum(['cover', 'contain']),
});

export const DesignSlideSchema = z.object({
  id: z.string(),
  index: z.number(),
  title: z.string(),
  backgroundColor: z.string().describe('Base background 6-digit hex color'),
  backgroundGradientEnd: z.string().describe('Optional subtle secondary background hex color, or same as backgroundColor'),
  backgroundImageUrl: z.string().describe('Background hero asset URL if provided, else ""'),
  layers: z.array(CanvasLayerSchema),
});

export const ComposeSlidesResponseSchema = z.object({
  artDirectionSummary: z.string(),
  slides: z.array(DesignSlideSchema),
});

export const CritiqueResponseSchema = z.object({
  overallScore: z.number().describe('Strict senior creative director score from 1.0 to 10.0'),
  scores: z.object({
    typographyHarmony: z.number(),
    contrastLegibility: z.number(),
    visualHierarchy: z.number(),
    gridAndSafeZones: z.number(),
    scrollStoppingImpact: z.number(),
  }),
  strengths: z.array(z.string()),
  issues: z.array(z.string()),
  artDirectorNote: z.string(),
  patchedSlide: DesignSlideSchema.describe(
    'Refined version of the slide fixing every contrast, overlap, margin, font-scale, or alignment issue'
  ),
});

export const PreferenceRuleExtractionSchema = z.object({
  summaryRule: z
    .string()
    .describe('Concise, reusable art-direction preference rule learned from the human designer edits'),
  sourceDiffSummary: z.string().describe('Brief factual summary of what layers the human changed'),
});
