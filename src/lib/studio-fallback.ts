import type {
  CreativeConceptPitch,
  CritiqueReport,
  DesignDNA,
  DesignSlide,
  FontTrainingItem,
  FontUsageProfile,
  SocialFormatSpec,
} from './types';

/**
 * Deterministic fallback studio generators used ONLY when the user explicitly opts into
 * Offline Demo Preview (before pasting an OpenAI API Key).
 */
export function buildOfflineConceptPitches(params: {
  brandName: string;
  headline?: string;
  brief: string;
  tone: string;
  formatSpec: SocialFormatSpec;
  fonts: FontTrainingItem[];
  slideCount: number;
}): { strategistNote: string; concepts: CreativeConceptPitch[] } {
  const isBurmese = /[\u1000-\u109F]/.test(`${params.headline || ''} ${params.brief}`);
  const serifFont = isBurmese
    ? 'Noto Serif Myanmar'
    : params.fonts.find((f) => f.profile.classification === 'editorial_serif')?.family ||
      'Playfair Display';
  const sansFont = isBurmese
    ? 'Noto Sans Myanmar'
    : params.fonts.find((f) => f.profile.classification === 'geometric_sans')?.family ||
      'Plus Jakarta Sans';
  const techFont = isBurmese
    ? 'Noto Sans Myanmar'
    : params.fonts.find((f) => f.profile.classification === 'grotesque_sans')?.family ||
      'Space Grotesk';

  const trimmedBrief = params.brief.trim() || 'Modern Social Campaign';
  const shortTopic =
    trimmedBrief.length <= 120
      ? trimmedBrief
      : `${trimmedBrief.slice(0, 117).replace(/\s+\S*$/, '')}.`;
  const userHeadline = params.headline?.trim() || 'Designed to stop the scroll with calm precision.';
  const brandUpper = (params.brandName || 'STUDIO BRAND').toUpperCase();

  const makeSlideOutline = (lead: string) =>
    params.slideCount > 1
      ? [
          lead,
          'Why legacy approaches lose attention in 1.5 seconds',
          'The 3-part craft framework built for retention',
          `Start with ${params.brandName || 'our studio'} today`,
        ].slice(0, params.slideCount)
      : [lead];

  return {
    strategistNote:
      'Offline Preview Mode active (no OpenAI API key connected yet). Connect your OpenAI API key in Studio Settings for live GPT-6 ideation, Vision DNA extraction, GPT-Image synthesis, and Vision Critique.',
    concepts: [
      {
        id: 'concept_editorial_authority',
        conceptName: 'Editorial Contrast & Calm Authority',
        archetypeUsed: 'bold_contrarian_statement',
        rationale: `Pairs high-contrast editorial typography (${serifFont}) with warm paper-stock negative space to stand out against noisy social feeds.`,
        eyebrowText: `${brandUpper} • FEATURE`,
        headlineText: userHeadline,
        subheadlineText: shortTopic,
        ctaText: 'EXPLORE NOW →',
        slideOutline: makeSlideOutline(userHeadline),
        headlineFont: serifFont,
        bodyFont: sansFont,
        palette: {
          backgroundHex: '#F6F1EA',
          backgroundGradientEndHex: '#E8DEC8',
          primaryTextHex: '#1C1917',
          secondaryTextHex: '#57534E',
          accentHex: '#C85A32',
          surfaceHex: '#26221E',
        },
        negativeSpaceImagePrompt:
          'Minimalist warm architectural pedestal bathed in late-afternoon studio sunlight, subject anchored lower-right, smooth soft plaster wall in upper-left 50% reserved as calm copy space, zero text.',
        layoutNotes:
          'Top-left editorial serif lockup above a rounded hero visual container with 84px outer grid margins.',
      },
      {
        id: 'concept_obsidian_metric',
        conceptName: 'Obsidian Spotlight & Proof Card',
        archetypeUsed: 'giant_stat_callout',
        rationale: `Uses precision dark-mode contrast and ${techFont} display geometry to project immediate modern authority.`,
        eyebrowText: `${brandUpper} • INSIGHT`,
        headlineText: '3.4× higher recall with intentional craft.',
        subheadlineText: shortTopic,
        ctaText: 'GET STARTED →',
        slideOutline: makeSlideOutline('3.4× higher recall with intentional craft.'),
        headlineFont: techFont,
        bodyFont: sansFont,
        palette: {
          backgroundHex: '#090D16',
          backgroundGradientEndHex: '#131C2E',
          primaryTextHex: '#F8FAFC',
          secondaryTextHex: '#94A3B8',
          accentHex: '#38BDF8',
          surfaceHex: '#111827',
        },
        negativeSpaceImagePrompt:
          'Sleek dark obsidian studio scene with subtle sapphire rim light in lower half, deep smooth matte navy upper 55% copy space, ultra clean, zero text.',
        layoutNotes:
          'High-chroma accent badge, bold grotesque display headline, and structured bento proof card.',
      },
      {
        id: 'concept_emerald_drop',
        conceptName: 'Botanical Hero & Urgent Capsule',
        archetypeUsed: 'product_hero_spotlight',
        rationale:
          'Deep forest surface paired with luminous lime-gold accents creates tactile luxury and clear CTA focus.',
        eyebrowText: `NEW DROP • ${brandUpper}`,
        headlineText: 'Crafted for everyday creative momentum.',
        subheadlineText: shortTopic,
        ctaText: 'CLAIM EARLY ACCESS',
        slideOutline: makeSlideOutline('Crafted for everyday creative momentum.'),
        headlineFont: serifFont,
        bodyFont: sansFont,
        palette: {
          backgroundHex: '#14261D',
          backgroundGradientEndHex: '#0C1712',
          primaryTextHex: '#F5F5F0',
          secondaryTextHex: '#CBD5C0',
          accentHex: '#B6E36B',
          surfaceHex: '#1E382B',
        },
        negativeSpaceImagePrompt:
          'Moody forest-green botanical studio podium with soft rim lighting in lower third, smooth dark emerald upper half negative copy space, editorial photography, no text.',
        layoutNotes:
          'Safe-zone-compliant vertical lockup with luminous pill badge and directional contrast scrim.',
      },
    ],
  };
}

export function buildOfflineComposedSlides(params: {
  concept: CreativeConceptPitch;
  formatSpec: SocialFormatSpec;
  heroImageUrl: string;
  uploadedProductUrl: string;
  selectedLogoUrl?: string;
  slideCount: number;
}): DesignSlide[] {
  const { concept, formatSpec, heroImageUrl, uploadedProductUrl, selectedLogoUrl } = params;
  const { width, height, safeZone } = formatSpec;
  const left = safeZone.left;
  const top = safeZone.top;
  const contentW = width - safeZone.left - safeZone.right;
  const count = Math.max(1, params.slideCount);

  return Array.from({ length: count }).map((_, idx) => {
    const slideHeadline =
      concept.slideOutline[idx] || (idx === 0 ? concept.headlineText : `${concept.headlineText} (${idx + 1})`);
    const eyebrow =
      count > 1 ? `0${idx + 1} / 0${count} • ${concept.eyebrowText}` : concept.eyebrowText;
    const isVerticalStory = formatSpec.id === 'story_reels';

    const layers: DesignSlide['layers'] = [];

    if (heroImageUrl) {
      if (selectedLogoUrl) {
      layers.push({
        id: `brand_logo_${idx}`,
        name: 'Brand Logo',
        type: 'image',
        x: width - safeZone.right - 210,
        y: top + 4,
        width: 210,
        height: 64,
        zIndex: 18,
        opacity: 1,
        rotation: 0,
        text: '',
        fontFamily: concept.bodyFont,
        fontSize: 20,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacing: 0,
        textAlign: 'right',
        textTransform: 'none',
        color: '#FFFFFF',
        fill: 'transparent',
        fillGradientEnd: 'transparent',
        gradientDirection: 'none',
        strokeColor: 'transparent',
        strokeWidth: 0,
        borderRadius: 8,
        paddingX: 0,
        paddingY: 0,
        shadowColor: 'transparent',
        shadowBlur: 0,
        shadowOffsetY: 0,
        imageUrl: selectedLogoUrl,
        objectFit: 'contain',
      });
    }

    layers.push({
        id: `scrim_${idx}`,
        name: 'Contrast Readability Scrim',
        type: 'scrim',
        x: 0,
        y: 0,
        width,
        height,
        zIndex: 1,
        opacity: 0.86,
        rotation: 0,
        text: '',
        fontFamily: concept.bodyFont,
        fontSize: 24,
        fontWeight: 500,
        lineHeight: 1.2,
        letterSpacing: 0,
        textAlign: 'left',
        textTransform: 'none',
        color: '#FFFFFF',
        fill: concept.palette.backgroundHex,
        fillGradientEnd: 'rgba(0,0,0,0.12)',
        gradientDirection: 'vertical',
        strokeColor: 'transparent',
        strokeWidth: 0,
        borderRadius: 0,
        paddingX: 0,
        paddingY: 0,
        shadowColor: 'transparent',
        shadowBlur: 0,
        shadowOffsetY: 0,
        imageUrl: '',
        objectFit: 'cover',
      });
    } else {
      if (selectedLogoUrl) {
      layers.push({
        id: `brand_logo_${idx}`,
        name: 'Brand Logo',
        type: 'image',
        x: width - safeZone.right - 210,
        y: top + 4,
        width: 210,
        height: 64,
        zIndex: 18,
        opacity: 1,
        rotation: 0,
        text: '',
        fontFamily: concept.bodyFont,
        fontSize: 20,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacing: 0,
        textAlign: 'right',
        textTransform: 'none',
        color: '#FFFFFF',
        fill: 'transparent',
        fillGradientEnd: 'transparent',
        gradientDirection: 'none',
        strokeColor: 'transparent',
        strokeWidth: 0,
        borderRadius: 8,
        paddingX: 0,
        paddingY: 0,
        shadowColor: 'transparent',
        shadowBlur: 0,
        shadowOffsetY: 0,
        imageUrl: selectedLogoUrl,
        objectFit: 'contain',
      });
    }

    layers.push({
        id: `hero_frame_${idx}`,
        name: 'Editorial Visual Surface',
        type: 'shape',
        x: left,
        y: isVerticalStory ? 880 : Math.round(height * 0.5),
        width: contentW,
        height: isVerticalStory ? 520 : Math.round(height * 0.34),
        zIndex: 2,
        opacity: 1,
        rotation: 0,
        text: '',
        fontFamily: concept.bodyFont,
        fontSize: 24,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacing: 0,
        textAlign: 'center',
        textTransform: 'none',
        color: concept.palette.primaryTextHex,
        fill: concept.palette.surfaceHex,
        fillGradientEnd: concept.palette.accentHex,
        gradientDirection: 'vertical',
        strokeColor: concept.palette.accentHex,
        strokeWidth: 2,
        borderRadius: 36,
        paddingX: 0,
        paddingY: 0,
        shadowColor: 'rgba(0,0,0,0.18)',
        shadowBlur: 32,
        shadowOffsetY: 14,
        imageUrl: '',
        objectFit: 'cover',
      });
    }

    if (uploadedProductUrl) {
      if (selectedLogoUrl) {
      layers.push({
        id: `brand_logo_${idx}`,
        name: 'Brand Logo',
        type: 'image',
        x: width - safeZone.right - 210,
        y: top + 4,
        width: 210,
        height: 64,
        zIndex: 18,
        opacity: 1,
        rotation: 0,
        text: '',
        fontFamily: concept.bodyFont,
        fontSize: 20,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacing: 0,
        textAlign: 'right',
        textTransform: 'none',
        color: '#FFFFFF',
        fill: 'transparent',
        fillGradientEnd: 'transparent',
        gradientDirection: 'none',
        strokeColor: 'transparent',
        strokeWidth: 0,
        borderRadius: 8,
        paddingX: 0,
        paddingY: 0,
        shadowColor: 'transparent',
        shadowBlur: 0,
        shadowOffsetY: 0,
        imageUrl: selectedLogoUrl,
        objectFit: 'contain',
      });
    }

    layers.push({
        id: `uploaded_asset_${idx}`,
        name: 'Brand / Product Asset',
        type: 'image',
        x: left + Math.round(contentW * 0.2),
        y: isVerticalStory ? 920 : Math.round(height * 0.53),
        width: Math.round(contentW * 0.6),
        height: isVerticalStory ? 440 : Math.round(height * 0.28),
        zIndex: 5,
        opacity: 1,
        rotation: 0,
        text: '',
        fontFamily: concept.bodyFont,
        fontSize: 24,
        fontWeight: 500,
        lineHeight: 1.2,
        letterSpacing: 0,
        textAlign: 'center',
        textTransform: 'none',
        color: '#FFFFFF',
        fill: 'transparent',
        fillGradientEnd: 'transparent',
        gradientDirection: 'none',
        strokeColor: 'transparent',
        strokeWidth: 0,
        borderRadius: 24,
        paddingX: 0,
        paddingY: 0,
        shadowColor: 'rgba(0,0,0,0.22)',
        shadowBlur: 28,
        shadowOffsetY: 12,
        imageUrl: uploadedProductUrl,
        objectFit: 'contain',
      });
    }

    if (selectedLogoUrl) {
      layers.push({
        id: `brand_logo_${idx}`,
        name: 'Brand Logo',
        type: 'image',
        x: width - safeZone.right - 210,
        y: top + 4,
        width: 210,
        height: 64,
        zIndex: 18,
        opacity: 1,
        rotation: 0,
        text: '',
        fontFamily: concept.bodyFont,
        fontSize: 20,
        fontWeight: 600,
        lineHeight: 1.2,
        letterSpacing: 0,
        textAlign: 'right',
        textTransform: 'none',
        color: '#FFFFFF',
        fill: 'transparent',
        fillGradientEnd: 'transparent',
        gradientDirection: 'none',
        strokeColor: 'transparent',
        strokeWidth: 0,
        borderRadius: 8,
        paddingX: 0,
        paddingY: 0,
        shadowColor: 'transparent',
        shadowBlur: 0,
        shadowOffsetY: 0,
        imageUrl: selectedLogoUrl,
        objectFit: 'contain',
      });
    }

    layers.push(
      {
        id: `eyebrow_${idx}`,
        name: 'Eyebrow Category Pill',
        type: 'badge',
        x: left,
        y: top + 12,
        width: Math.min(420, contentW),
        height: 54,
        zIndex: 10,
        opacity: 1,
        rotation: 0,
        text: eyebrow,
        fontFamily: concept.bodyFont,
        fontSize: 21,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacing: 0.08,
        textAlign: 'center',
        textTransform: 'uppercase',
        color: concept.palette.backgroundHex,
        fill: concept.palette.accentHex,
        fillGradientEnd: 'transparent',
        gradientDirection: 'none',
        strokeColor: 'transparent',
        strokeWidth: 0,
        borderRadius: 999,
        paddingX: 26,
        paddingY: 14,
        shadowColor: 'transparent',
        shadowBlur: 0,
        shadowOffsetY: 0,
        imageUrl: '',
        objectFit: 'cover',
      },
      {
        id: `headline_${idx}`,
        name: 'Primary Display Headline',
        type: 'text',
        x: left,
        y: top + 98,
        width: contentW,
        height: 250,
        zIndex: 11,
        opacity: 1,
        rotation: 0,
        text: slideHeadline,
        fontFamily: concept.headlineFont,
        fontSize: formatSpec.id === 'instagram_square' ? 78 : 88,
        fontWeight: 700,
        lineHeight: 1.04,
        letterSpacing: -0.02,
        textAlign: 'left',
        textTransform: 'none',
        color: heroImageUrl ? '#FFFFFF' : concept.palette.primaryTextHex,
        fill: 'transparent',
        fillGradientEnd: 'transparent',
        gradientDirection: 'none',
        strokeColor: 'transparent',
        strokeWidth: 0,
        borderRadius: 0,
        paddingX: 0,
        paddingY: 0,
        shadowColor: 'transparent',
        shadowBlur: 0,
        shadowOffsetY: 0,
        imageUrl: '',
        objectFit: 'cover',
      },
      {
        id: `subhead_${idx}`,
        name: 'Supporting Copy',
        type: 'text',
        x: left,
        y: top + 368,
        width: Math.round(contentW * 0.9),
        height: 120,
        zIndex: 12,
        opacity: 1,
        rotation: 0,
        text: concept.subheadlineText,
        fontFamily: concept.bodyFont,
        fontSize: 33,
        fontWeight: 500,
        lineHeight: 1.42,
        letterSpacing: 0,
        textAlign: 'left',
        textTransform: 'none',
        color: heroImageUrl ? '#E2E8F0' : concept.palette.secondaryTextHex,
        fill: 'transparent',
        fillGradientEnd: 'transparent',
        gradientDirection: 'none',
        strokeColor: 'transparent',
        strokeWidth: 0,
        borderRadius: 0,
        paddingX: 0,
        paddingY: 0,
        shadowColor: 'transparent',
        shadowBlur: 0,
        shadowOffsetY: 0,
        imageUrl: '',
        objectFit: 'cover',
      },
      {
        id: `cta_${idx}`,
        name: 'Call-To-Action Pill',
        type: 'badge',
        x: left,
        y: height - safeZone.bottom - 76,
        width: 340,
        height: 68,
        zIndex: 15,
        opacity: 1,
        rotation: 0,
        text: count > 1 && idx < count - 1 ? 'SWIPE NEXT →' : concept.ctaText,
        fontFamily: concept.bodyFont,
        fontSize: 22,
        fontWeight: 700,
        lineHeight: 1.0,
        letterSpacing: 0.06,
        textAlign: 'center',
        textTransform: 'uppercase',
        color: concept.palette.backgroundHex,
        fill: heroImageUrl ? concept.palette.accentHex : concept.palette.primaryTextHex,
        fillGradientEnd: 'transparent',
        gradientDirection: 'none',
        strokeColor: 'transparent',
        strokeWidth: 0,
        borderRadius: 999,
        paddingX: 30,
        paddingY: 18,
        shadowColor: 'rgba(0,0,0,0.18)',
        shadowBlur: 20,
        shadowOffsetY: 8,
        imageUrl: '',
        objectFit: 'cover',
      }
    );

    return {
      id: `slide_${idx + 1}`,
      index: idx,
      title: count > 1 ? `Slide ${idx + 1}` : 'Primary Post',
      backgroundColor: concept.palette.backgroundHex,
      backgroundGradientEnd: concept.palette.backgroundGradientEndHex,
      backgroundImageUrl: heroImageUrl,
      layers,
    };
  });
}

export function buildOfflineReferenceDNA(): DesignDNA {
  return {
    compositionArchetype: 'editorial_asymmetric_top_lockup',
    gridColumns: 6,
    marginPct: 8,
    whitespaceRatio: 0.36,
    zones: [
      { role: 'eyebrow_badge', xPct: 0.08, yPct: 0.07, wPct: 0.3, hPct: 0.05, alignment: 'left' },
      { role: 'primary_headline', xPct: 0.08, yPct: 0.14, wPct: 0.84, hPct: 0.2, alignment: 'left' },
      { role: 'hero_visual', xPct: 0.08, yPct: 0.42, wPct: 0.84, hPct: 0.44, alignment: 'center' },
      { role: 'cta_footer', xPct: 0.08, yPct: 0.89, wPct: 0.36, hPct: 0.06, alignment: 'left' },
    ],
    backgroundHex: '#F4EFE8',
    primaryTextHex: '#18181B',
    secondaryTextHex: '#52525B',
    accentHex: '#D95D39',
    mood: 'editorial modern contrast',
    headlineStyle: 'Bold display headline with tight 1.03 leading and -0.02em tracking',
    supportingStyle: 'Tracked uppercase category badge + clean geometric sans subhead',
    visualMedium: 'Studio composition with reserved negative space',
    whyItWorks: 'Preview DNA profile (connect OpenAI API key for live Vision reverse-engineering).',
  };
}

export function buildOfflineFontProfile(family: string): FontUsageProfile {
  const isSerif = /serif|playfair|garamond|times|georgia|bodoni|lora/i.test(family);
  const isMono = /mono|code|courier/i.test(family);
  return {
    classification: isMono ? 'monospace' : isSerif ? 'editorial_serif' : 'geometric_sans',
    vibeTags: isSerif
      ? ['editorial', 'refined', 'crafted', 'expressive']
      : ['modern', 'clean', 'versatile', 'crisp'],
    strokeContrast: isSerif ? 'high' : 'low',
    xHeight: 'tall',
    primaryRoles: isMono
      ? ['eyebrow_badge', 'numeric_stat']
      : isSerif
        ? ['headline', 'numeric_stat']
        : ['headline', 'subhead', 'body', 'eyebrow_badge'],
    idealHeadlineLineHeight: isSerif ? 1.02 : 1.05,
    idealHeadlineTrackingEm: -0.02,
    idealBodyLineHeight: 1.42,
    uppercaseSuitability: isSerif ? 'avoid' : 'excellent',
    pairingRule: isSerif
      ? `Pair sentence-case ${family} headlines with a clean neutral sans-serif like Plus Jakarta Sans for body and CTA pills.`
      : `Use ${family} across modern bold headlines or pair as a crisp body companion beneath an editorial serif.`,
    avoidRule: 'Preview typography profile (connect OpenAI API key for live Vision specimen analysis).',
  };
}

export function buildOfflineCritique(slide: DesignSlide, spec: SocialFormatSpec): CritiqueReport {
  const patched: DesignSlide = structuredClone(slide);
  const issues: string[] = [];
  const strengths: string[] = [
    'Clean separation between display headline scale and supporting body copy.',
    'Layered editable vector typography preserves razor-sharp brand font rendering.',
  ];

  for (const layer of patched.layers) {
    if (layer.x < spec.safeZone.left && layer.type !== 'scrim') {
      issues.push(`Layer "${layer.name}" intruded into left safe margin (${layer.x}px < ${spec.safeZone.left}px).`);
      layer.x = spec.safeZone.left;
    }
    if (layer.y < spec.safeZone.top && layer.type !== 'scrim') {
      issues.push(`Layer "${layer.name}" entered top UI safe zone (${layer.y}px < ${spec.safeZone.top}px).`);
      layer.y = spec.safeZone.top;
    }
    if (layer.type === 'text' && layer.fontSize >= 64 && layer.lineHeight > 1.16) {
      issues.push(`Display headline "${layer.name}" had loose leading (${layer.lineHeight}); tightened to 1.04.`);
      layer.lineHeight = 1.04;
    }
  }

  if (issues.length === 0) {
    issues.push('Consider boosting headline scale by ~6% for slightly stronger mobile feed thumb-stop.');
    const headline = patched.layers.find((l) => l.type === 'text' && l.fontSize >= 60);
    if (headline) headline.fontSize = Math.min(116, Math.round(headline.fontSize * 1.06));
  }

  return {
    overallScore: issues.length > 1 ? 8.1 : 8.9,
    scores: {
      typographyHarmony: 9.0,
      contrastLegibility: 8.8,
      visualHierarchy: 8.9,
      gridAndSafeZones: issues.length > 1 ? 7.8 : 9.1,
      scrollStoppingImpact: 8.7,
    },
    strengths,
    issues,
    artDirectorNote:
      'Offline heuristic check complete. Connect your OpenAI API key in Studio Settings to run live GPT-6 Vision pixel inspection on the rendered PNG.',
    patchedSlide: patched,
  };
}
