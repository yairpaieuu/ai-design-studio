export type SocialFormatId =
  | 'instagram_portrait'
  | 'instagram_square'
  | 'story_reels'
  | 'linkedin_carousel';

export interface SocialFormatSpec {
  id: SocialFormatId;
  label: string;
  platform: string;
  aspectRatio: string;
  width: number;
  height: number;
  isMultiSlideDefault: boolean;
  safeZone: {
    top: number;
    bottom: number;
    left: number;
    right: number;
    note: string;
  };
}

export const SOCIAL_FORMATS: Record<SocialFormatId, SocialFormatSpec> = {
  instagram_portrait: {
    id: 'instagram_portrait',
    label: 'Instagram Portrait (4:5)',
    platform: 'Instagram Feed',
    aspectRatio: '4:5',
    width: 1080,
    height: 1350,
    isMultiSlideDefault: false,
    safeZone: {
      top: 84,
      bottom: 96,
      left: 84,
      right: 84,
      note: '84px editorial outer margin for maximum mobile feed breathing room.',
    },
  },
  instagram_square: {
    id: 'instagram_square',
    label: 'Universal Square (1:1)',
    platform: 'Instagram / LinkedIn / Facebook',
    aspectRatio: '1:1',
    width: 1080,
    height: 1080,
    isMultiSlideDefault: false,
    safeZone: {
      top: 80,
      bottom: 80,
      left: 80,
      right: 80,
      note: '80px balanced margin across all four edges.',
    },
  },
  story_reels: {
    id: 'story_reels',
    label: 'Story / Reels / TikTok (9:16)',
    platform: 'IG Stories, Reels & TikTok',
    aspectRatio: '9:16',
    width: 1080,
    height: 1920,
    isMultiSlideDefault: false,
    safeZone: {
      top: 230,
      bottom: 390,
      left: 84,
      right: 148,
      note: 'Avoid top 230px profile bar, bottom 390px caption/CTA overlay, and right 148px action rail.',
    },
  },
  linkedin_carousel: {
    id: 'linkedin_carousel',
    label: 'Multi-Slide Carousel (4:5)',
    platform: 'Instagram & LinkedIn Carousel',
    aspectRatio: '4:5',
    width: 1080,
    height: 1350,
    isMultiSlideDefault: true,
    safeZone: {
      top: 84,
      bottom: 104,
      left: 84,
      right: 84,
      note: 'Keep slide counter & swipe cues consistent across 84px editorial grid.',
    },
  },
};

// ==========================================
// PILLAR 1: DESIGN KNOWLEDGE
// ==========================================
export type KnowledgeCategory =
  | 'hierarchy_grid'
  | 'color_contrast'
  | 'typography_craft'
  | 'platform_safe_zones'
  | 'visual_composition'
  | 'carousel_storytelling';

export interface DesignKnowledgeItem {
  id: string;
  title: string;
  category: KnowledgeCategory;
  content: string;
  platformTags: string[];
  priority: number; // 1-10
  embedding: number[] | null;
  createdAt: string;
}

// ==========================================
// PILLAR 2: VISUAL REFERENCES (DESIGN DNA)
// ==========================================
export interface DesignDNAZone {
  role: 'eyebrow_badge' | 'primary_headline' | 'subheadline' | 'hero_visual' | 'cta_footer' | 'accent_stat';
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  alignment: 'left' | 'center' | 'right';
}

export interface DesignDNA {
  compositionArchetype: string;
  gridColumns: number;
  marginPct: number;
  whitespaceRatio: number;
  zones: DesignDNAZone[];
  backgroundHex: string;
  primaryTextHex: string;
  secondaryTextHex: string;
  accentHex: string;
  mood: string;
  headlineStyle: string;
  supportingStyle: string;
  visualMedium: string;
  whyItWorks: string;
}

export interface VisualReferenceItem {
  id: string;
  title: string;
  imageUrl: string;
  platformFormat: SocialFormatId;
  tags: string[];
  dna: DesignDNA;
  embedding: number[] | null;
  createdAt: string;
}

// ==========================================
// PILLAR 3: FONT USAGE & TYPOGRAPHY PROFILES
// ==========================================
export type FontClassification =
  | 'editorial_serif'
  | 'geometric_sans'
  | 'grotesque_sans'
  | 'humanist_sans'
  | 'display_brutalist'
  | 'monospace';

export type FontRole = 'headline' | 'subhead' | 'body' | 'eyebrow_badge' | 'numeric_stat';

export interface FontUsageProfile {
  classification: FontClassification;
  vibeTags: string[];
  strokeContrast: 'low' | 'medium' | 'high';
  xHeight: 'compact' | 'moderate' | 'tall';
  primaryRoles: FontRole[];
  idealHeadlineLineHeight: number;
  idealHeadlineTrackingEm: number;
  idealBodyLineHeight: number;
  uppercaseSuitability: 'excellent' | 'moderate' | 'avoid';
  pairingRule: string;
  avoidRule: string;
}

export interface FontTrainingItem {
  id: string;
  family: string;
  source: 'google' | 'upload';
  fontUrl: string | null;
  specimenDataUrl: string | null;
  weights: number[];
  profile: FontUsageProfile;
  embedding: number[] | null;
  createdAt: string;
}

// ==========================================
// PILLAR 4: CREATIVE IDEA & HOOK VAULT
// ==========================================
export interface IdeaVaultItem {
  id: string;
  title: string;
  archetype: string;
  hookFormula: string;
  copyStructure: string;
  visualDirection: string;
  bestForPlatforms: SocialFormatId[];
  exampleHeadline: string;
  performanceScore: number; // 1-10
  isWinner: boolean;
  embedding: number[] | null;
  createdAt: string;
}

// ==========================================
// LEARNED USER EDIT PREFERENCES (FLYWHEEL)
// ==========================================
export interface LearnedPreferenceRule {
  id: string;
  brandName: string;
  summaryRule: string;
  sourceDiffSummary: string;
  createdAt: string;
}

export interface LogoAsset {
  id: string;
  name: string;
  url: string;
  createdAt: string;
}

// ==========================================
// EDITABLE CANVAS SCENE GRAPH
// ==========================================
export type CanvasLayerType = 'text' | 'badge' | 'shape' | 'scrim' | 'image';

export interface CanvasLayer {
  id: string;
  name: string;
  type: CanvasLayerType;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  opacity: number;
  rotation: number;
  // Text & Badge typography properties
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  lineHeight: number;
  letterSpacing: number; // in em, e.g. -0.02 or 0.08
  textAlign: 'left' | 'center' | 'right';
  textTransform: 'none' | 'uppercase' | 'lowercase';
  color: string;
  // Shape, Badge & Scrim fill properties
  fill: string;
  fillGradientEnd: string;
  gradientDirection: 'none' | 'vertical' | 'horizontal' | 'radial';
  strokeColor: string;
  strokeWidth: number;
  borderRadius: number;
  paddingX: number;
  paddingY: number;
  // Shadow properties
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetY: number;
  // Image properties
  imageUrl: string;
  objectFit: 'cover' | 'contain';
}

export interface DesignSlide {
  id: string;
  index: number;
  title: string;
  backgroundColor: string;
  backgroundGradientEnd: string;
  backgroundImageUrl: string;
  layers: CanvasLayer[];
}

export interface CreativeConceptPitch {
  id: string;
  conceptName: string;
  archetypeUsed: string;
  rationale: string;
  eyebrowText: string;
  headlineText: string;
  subheadlineText: string;
  ctaText: string;
  slideOutline: string[];
  headlineFont: string;
  bodyFont: string;
  palette: {
    backgroundHex: string;
    backgroundGradientEndHex: string;
    primaryTextHex: string;
    secondaryTextHex: string;
    accentHex: string;
    surfaceHex: string;
  };
  negativeSpaceImagePrompt: string;
  layoutNotes: string;
}

export interface CritiqueReport {
  overallScore: number; // 1 - 10
  scores: {
    typographyHarmony: number;
    contrastLegibility: number;
    visualHierarchy: number;
    gridAndSafeZones: number;
    scrollStoppingImpact: number;
  };
  strengths: string[];
  issues: string[];
  artDirectorNote: string;
  patchedSlide: DesignSlide | null;
}

export interface DesignProject {
  id: string;
  name: string;
  brandName: string;
  brief: string;
  targetAudience: string;
  tone: string;
  format: SocialFormatId;
  width: number;
  height: number;
  slides: DesignSlide[];
  originalAiSlides: DesignSlide[] | null;
  selectedConcept: CreativeConceptPitch | null;
  latestCritique: CritiqueReport | null;
  approvedForFineTuning: boolean;
  updatedAt: string;
}

export interface OpenAIConfigSettings {
  apiKey: string;
  strategistModel: string;
  composerModel: string;
  visionModel: string;
  imageModel: string;
  embeddingModel: string;
}
