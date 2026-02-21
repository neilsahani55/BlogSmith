/**
 * Intelligent component extraction and enhancement
 * Post-processes Gemini output to ensure high-quality components
 */

import { PromptComponents } from '../prompt-schema';
import { BrandStyle, styleProfiles } from './style-profiles';
import { PromptIntent, intentPatterns } from './intent-patterns';

export interface EnhancedPromptComponents extends PromptComponents {
  metadata: {
    contentType: string;
    tone: string;
    suggestedAspectRatio: string;
    complexity: number;
  };
}

export class ComponentGenerator {
  /**
   * Enhance subject definition with context-aware details
   */
  enhanceSubject(
    rawSubject: string,
    context: {
      keywords: string[];
      entities: string[];
      tone: string;
      style?: BrandStyle;
      intent?: PromptIntent;
    }
  ): string {
    // Extract primary subject
    const primarySubject = rawSubject.trim();
    
    // Add 2-4 key characteristics from context
    const characteristics: string[] = [];
    
    // Add top keywords (skip first if it's already the subject)
    const relevantKeywords = context.keywords
      .filter(k => !primarySubject.toLowerCase().includes(k.toLowerCase()))
      .slice(0, 3);
    characteristics.push(...relevantKeywords);
    
    // Add tone-based characteristic
    if (context.tone && !characteristics.includes(context.tone)) {
      characteristics.push(context.tone);
    }

    // Add intent-based bias
    if (context.intent && intentPatterns[context.intent]) {
      const intent = intentPatterns[context.intent];
      if (intent.detailBias && !characteristics.some(c => intent.detailBias.includes(c))) {
        characteristics.push(intent.detailBias);
      }
    }
    
    // Combine
    if (characteristics.length > 0) {
      return `${primarySubject} with ${characteristics.slice(0, 4).join(', ')}`;
    }
    
    return primarySubject;
  }

  /**
   * Enhance environment with specific details
   */
  enhanceEnvironment(
    rawEnvironment: string,
    context: {
      contentType: string;
      tone: string;
      hasTimeReference: boolean;
      style?: BrandStyle;
    }
  ): string {
    let enhanced = rawEnvironment;
    
    // Apply Style Profile Environment bias if applicable
    if (context.style && styleProfiles[context.style] && styleProfiles[context.style].visualStyle) {
       // Only append if it fits the context (simple heuristic)
       if (context.style === 'modernSaaS' && !enhanced.includes('abstract')) {
         enhanced += ', clean abstract background';
       } else if (context.style === 'minimalBlog' && !enhanced.includes('minimal')) {
         enhanced += ', minimal setting with negative space';
       }
    }

    // Add time of day if not present and content suggests it
    const timeKeywords = ['morning', 'afternoon', 'evening', 'night', 'golden hour'];
    const hasTime = timeKeywords.some(t => enhanced.toLowerCase().includes(t));
    
    if (!hasTime && context.hasTimeReference) {
      // Default based on tone
      if (context.tone.includes('warm') || context.tone.includes('friendly')) {
        enhanced += ', during golden hour';
      } else if (context.tone.includes('professional')) {
        enhanced += ', in well-lit space';
      }
    }
    
    // Add indoor/outdoor if not specified
    const hasLocation = ['indoor', 'outdoor', 'inside', 'outside'].some(
      l => enhanced.toLowerCase().includes(l)
    );
    
    if (!hasLocation) {
      if (context.contentType.includes('office') || context.contentType.includes('workspace')) {
        enhanced = 'in professional indoor ' + enhanced;
      }
    }
    
    return enhanced;
  }

  /**
   * Enhance lighting with technical details
   */
  enhanceLighting(
    rawLighting: string,
    context: {
      mood: string;
      visualStyle: string;
      style?: BrandStyle;
    }
  ): string {
    let enhanced = rawLighting;

    // Apply Style Profile Lighting
    if (context.style && styleProfiles[context.style] && styleProfiles[context.style].lighting) {
      const styleLighting = styleProfiles[context.style].lighting;
      if (!enhanced.includes(styleLighting)) {
        enhanced = `${styleLighting}, ${enhanced}`;
      }
    }
    
    // Ensure lighting type is specified
    const lightingTypes = [
      'natural', 'studio', 'soft', 'dramatic', 'ambient',
      'volumetric', 'golden hour', 'diffused', 'backlit',
      'cinematic lighting', 'rim light', 'high-key'
    ];
    
    const hasLightingType = lightingTypes.some(
      type => enhanced.toLowerCase().includes(type)
    );
    
    if (!hasLightingType) {
      // Infer from mood
      if (context.mood.includes('dramatic') || context.mood.includes('mysterious')) {
        enhanced = 'cinematic lighting, dramatic shadows ' + enhanced;
      } else if (context.mood.includes('peaceful') || context.mood.includes('calm')) {
        enhanced = 'soft diffused natural light ' + enhanced;
      } else {
        enhanced = 'professional studio lighting ' + enhanced;
      }
    }
    
    // Add color temperature if visual style suggests it
    if (context.visualStyle.includes('warm') && !enhanced.includes('warm')) {
      enhanced += ', warm color temperature';
    } else if (context.visualStyle.includes('cool') && !enhanced.includes('cool')) {
      enhanced += ', cool color temperature';
    }
    
    return enhanced;
  }

  /**
   * Enhance camera composition with lens language
   */
  enhanceCamera(
    rawCamera: string,
    context: {
      contentType: string;
      tone: string;
      intent?: PromptIntent;
    }
  ): string {
    let enhanced = rawCamera;

    // Apply Intent-based Composition
    if (context.intent && intentPatterns[context.intent]) {
      const intentComp = intentPatterns[context.intent].composition;
      if (!enhanced.includes(intentComp)) {
        enhanced = `${intentComp}, ${enhanced}`;
      }
    }

    // Add Lens Language if missing
    const hasLens = ['mm', 'lens', 'macro', 'wide angle', 'telephoto'].some(t => enhanced.toLowerCase().includes(t));
    if (!hasLens) {
      if (context.contentType.includes('product')) {
        enhanced += ', 85mm macro lens, shallow depth of field';
      } else if (context.contentType.includes('landscape') || context.contentType.includes('room')) {
        enhanced += ', 24mm wide angle lens';
      } else if (context.contentType.includes('portrait')) {
        enhanced += ', 50mm portrait lens, bokeh background';
      } else {
        enhanced += ', 35mm cinematic lens';
      }
    }

    return enhanced;
  }

  /**
   * Generate smart negative prompts based on context
   */
  generateNegativePrompts(context: {
    visualStyle: string;
    mood: string;
    contentType: string;
    tone: string;
    style?: BrandStyle;
  }): string {
    const negativeTerms = new Set<string>();
    
    // Universal quality exclusions
    negativeTerms.add('blurry');
    negativeTerms.add('low quality');
    negativeTerms.add('distorted');
    negativeTerms.add('artifacts');
    negativeTerms.add('watermark');
    negativeTerms.add('text overlay');
    
    // Apply Style Profile Negatives
    if (context.style && styleProfiles[context.style]) {
      styleProfiles[context.style].negativePrompts.forEach(term => negativeTerms.add(term));
    }

    // Style-based exclusions
    if (context.visualStyle.includes('realistic') || context.visualStyle.includes('photographic')) {
      negativeTerms.add('cartoon');
      negativeTerms.add('animated');
      negativeTerms.add('illustration');
      negativeTerms.add('drawing');
    }
    
    if (context.visualStyle.includes('minimalist') || context.visualStyle.includes('clean')) {
      negativeTerms.add('cluttered');
      negativeTerms.add('busy');
      negativeTerms.add('complex');
      negativeTerms.add('ornate');
    }
    
    if (context.visualStyle.includes('modern') || context.visualStyle.includes('contemporary')) {
      negativeTerms.add('vintage');
      negativeTerms.add('retro');
      negativeTerms.add('old-fashioned');
    }
    
    // Tone-based exclusions
    if (context.tone.includes('professional') || context.tone.includes('corporate')) {
      negativeTerms.add('amateur');
      negativeTerms.add('casual');
      negativeTerms.add('messy');
      negativeTerms.add('unprofessional');
    }
    
    // Content type exclusions
    if (context.contentType.includes('product') || context.contentType.includes('commercial')) {
      negativeTerms.add('people in background');
      negativeTerms.add('distracting elements');
    }
    
    // Human figure specific (if content involves people)
    if (context.contentType.includes('person') || context.contentType.includes('portrait')) {
      negativeTerms.add('extra limbs');
      negativeTerms.add('deformed');
      negativeTerms.add('bad anatomy');
      negativeTerms.add('disfigured');
    }
    
    return Array.from(negativeTerms).sort().join(', ');
  }

  /**
   * Determine optimal aspect ratio based on content type
   */
  determineAspectRatio(context: {
    contentType: string;
    platform: string;
    purpose?: string;
    intent?: PromptIntent;
  }): string {
    // Check for explicit intent first
    if (context.intent && intentPatterns[context.intent]) {
      return intentPatterns[context.intent].aspectRatio;
    }

    // Check for explicit aspect ratio keywords
    const content = context.contentType.toLowerCase();
    
    // Portrait formats
    if (
      content.includes('portrait') ||
      content.includes('headshot') ||
      content.includes('profile') ||
      content.includes('person standing')
    ) {
      return '2:3'; // Portrait
    }
    
    // Square formats
    if (
      content.includes('instagram') ||
      content.includes('product photo') ||
      content.includes('square') ||
      context.purpose?.includes('social media post')
    ) {
      return '1:1'; // Square
    }
    
    // Vertical formats (social media stories)
    if (
      content.includes('story') ||
      content.includes('tiktok') ||
      content.includes('reels') ||
      content.includes('vertical')
    ) {
      return '9:16'; // Vertical
    }
    
    // Ultra-wide formats
    if (
      content.includes('banner') ||
      content.includes('header') ||
      content.includes('panorama') ||
      content.includes('landscape')
    ) {
      return '21:9'; // Ultra-wide
    }
    
    // Default: Standard landscape (best for blog headers, YouTube thumbnails)
    return '16:9';
  }

  /**
   * Determine stylize parameter for Midjourney based on content
   */
  determineStylizeLevel(context: {
    visualStyle: string;
    mood: string;
    contentType: string;
  }): number {
    const style = context.visualStyle.toLowerCase();
    const mood = context.mood.toLowerCase();
    
    // High stylization (750-1000) - Artistic, creative content
    const highStyleKeywords = [
      'artistic', 'creative', 'imaginative', 'expressive',
      'painterly', 'illustrated', 'fantasy', 'abstract',
      'dramatic', 'vibrant', 'bold'
    ];
    
    // Low stylization (250-500) - Photorealistic, documentary
    const lowStyleKeywords = [
      'realistic', 'photographic', 'documentary', 'natural',
      'authentic', 'candid', 'true-to-life', 'lifelike',
      'professional photography', 'editorial'
    ];
    
    // Check for high stylization
    if (highStyleKeywords.some(keyword => 
      style.includes(keyword) || mood.includes(keyword)
    )) {
      return 850;
    }
    
    // Check for low stylization
    if (lowStyleKeywords.some(keyword => 
      style.includes(keyword) || mood.includes(keyword)
    )) {
      return 400;
    }
    
    // Balanced default
    return 650;
  }

  /**
   * Assess content complexity for advanced processing decisions
   */
  assessComplexity(components: PromptComponents): number {
    let complexity = 0;
    
    // Count meaningful components
    const componentValues = Object.values(components);
    const filledComponents = componentValues.filter(
      v => v && typeof v === 'string' && v.trim().length > 10
    ).length;
    
    complexity += (filledComponents / 10) * 0.4; // 40% weight
    
    // Check for specific technical terms
    const technicalTerms = [
      'volumetric', 'ray tracing', 'depth of field', 'bokeh',
      'chromatic aberration', 'lens flare', 'cinematic',
      'anamorphic', 'tilt-shift'
    ];
    
    const allText = componentValues.join(' ').toLowerCase();
    const technicalCount = technicalTerms.filter(term => 
      allText.includes(term)
    ).length;
    
    complexity += Math.min(technicalCount / 5, 1) * 0.3; // 30% weight
    
    // Check total length
    const totalLength = allText.length;
    if (totalLength > 500) {
      complexity += 0.3; // 30% weight
    } else if (totalLength > 300) {
      complexity += 0.2;
    } else {
      complexity += 0.1;
    }
    
    return Math.min(complexity, 1.0);
  }
}

export const componentGenerator = new ComponentGenerator();
