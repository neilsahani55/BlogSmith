/**
 * Enhanced prompt generator with intelligent formatting
 * Integrates component generators, formatters, and quality scoring
 */

import { PromptComponents, LengthMode, UnifiedAnalysis, ImageType, UserPromptOptions } from './prompt-schema';
import { componentGenerator } from './utils/component-generators';
import { platformFormatter, PlatformType } from './utils/platform-formatters';
import { qualityScorer } from './utils/quality-scorer';
import { BrandStyle } from './utils/style-profiles';
import { PromptIntent } from './utils/intent-patterns';
import { buildMasterPrompt } from './utils/master-prompt';
import { resolveStyleConflicts } from './utils/conflict-resolver';

function sanitizeComponent(text: string): string {
  if (!text) return text;
  // Banned vague adjectives that add no visual value
  const banned = ['nice', 'good', 'beautiful', 'great', 'amazing', 'awesome', 'cool', 'professional look', 'modern design'];
  let t = text;

  for (const w of banned) {
    t = t.replace(new RegExp(`\\b${w}\\b`, 'gi'), '');
  }

  // Enforce visual specificity if text is too short/abstract
  if (t.length < 20 && !t.includes(' ')) {
      // If it's just one word or very short, try to expand it with generic but concrete attributes
      // Ideally this should be context-aware, but as a fallback:
      if (t.toLowerCase().includes('office')) t += ' with wooden desks and large windows';
      if (t.toLowerCase().includes('mood')) t += ' with calm lighting and subtle shadows';
  }

  // Collapse double spaces
  return t.replace(/\s+/g, ' ').trim();
}

export interface PromptVariant {
  name: string;
  prompts: {
    midjourney: string;
    dalle: string;
    stableDiffusion: string;
    flux: string;
  };
}

export interface EnhancedPromptOutput {
  midjourney: {
    prompt: string;
    parameters: Record<string, any>;
    qualityScore: number;
  };
  dalle: {
    prompt: string;
    parameters: Record<string, any>;
    qualityScore: number;
  };
  stableDiffusion: {
    prompt: string;
    negativePrompt: string;
    parameters: Record<string, any>;
    qualityScore: number;
  };
  flux: {
    prompt: string;
    parameters: Record<string, any>;
    qualityScore: number;
  };
  masterPrompt: string; // Universal prompt
  variants?: PromptVariant[];
  debugInfo?: {
    styleProfile: string;
    intent: string;
    lengthMode: string;
    appliedRules: string[];
  };
  metadata: {
    suggestedAspectRatio: string;
    complexity: number;
    overallQualityRating: string;
    suggestions: string[];
  };
}

/**
 * Generate platform-specific prompts with quality scoring
 */
export class PromptGenerator {
  static generateEnhancedPrompts(
    components: PromptComponents,
    context: {
      contentType: string;
      tone: string;
      keywords: string[];
      style?: BrandStyle;
      intent?: PromptIntent;
      lengthMode?: LengthMode;
      analysis?: UnifiedAnalysis;
      imageType?: ImageType;
      userOptions?: UserPromptOptions;
    }
  ): EnhancedPromptOutput {
    // Enhance components with intelligent post-processing
    let enhancedComponents: PromptComponents = {
      subject: componentGenerator.enhanceSubject(components.subject, {
        keywords: context.keywords,
        entities: [],
        tone: context.tone,
        style: context.style,
        intent: context.intent
      }),
      action_context: components.action_context,
      environment: componentGenerator.enhanceEnvironment(components.environment, {
        contentType: context.contentType,
        tone: context.tone,
        hasTimeReference: components.lighting_color?.toLowerCase().includes('hour') || false,
        style: context.style
      }),
      mood_story: components.mood_story,
      visual_style: components.visual_style,
      lighting_color: componentGenerator.enhanceLighting(components.lighting_color, {
        mood: components.mood_story,
        visualStyle: components.visual_style,
        style: context.style
      }),
      camera_composition: componentGenerator.enhanceCamera(components.camera_composition, {
        contentType: context.contentType,
        tone: context.tone,
        intent: context.intent
      }),
      detail_texture: components.detail_texture,
      quality_realism: components.quality_realism || 'high quality, professional grade, sharp focus, 4K resolution',
      negative_constraints: componentGenerator.generateNegativePrompts({
        visualStyle: components.visual_style,
        mood: components.mood_story,
        contentType: context.contentType,
        tone: context.tone,
        style: context.style
      })
    };

    // De-vagueness pass
    enhancedComponents.subject = sanitizeComponent(enhancedComponents.subject);
    enhancedComponents.environment = sanitizeComponent(enhancedComponents.environment);
    enhancedComponents.visual_style = sanitizeComponent(enhancedComponents.visual_style);
    enhancedComponents.mood_story = sanitizeComponent(enhancedComponents.mood_story);

    // Conflict Resolution
    enhancedComponents = resolveStyleConflicts(enhancedComponents);

    // Ensure minimal defaults to avoid completeness penalties
    if (!enhancedComponents.detail_texture || enhancedComponents.detail_texture.length < 10) {
      enhancedComponents.detail_texture = 'clean, crisp details without visual clutter';
    }
    
    if (!enhancedComponents.camera_composition || enhancedComponents.camera_composition.length < 10) {
      enhancedComponents.camera_composition = 'balanced composition with a clear focal point';
    }
    
    if (!enhancedComponents.negative_constraints || enhancedComponents.negative_constraints.length < 10) {
      enhancedComponents.negative_constraints = 'no blurriness, no distortion, no watermarks, no generic stock-photo look';
    }

    if (!enhancedComponents.lighting_color || enhancedComponents.lighting_color.length < 5) {
      enhancedComponents.lighting_color = 'soft, natural lighting with balanced exposure';
    }

    if (!enhancedComponents.mood_story || enhancedComponents.mood_story.length < 5) {
      enhancedComponents.mood_story = 'professional, focused atmosphere';
    }

    if (!enhancedComponents.quality_realism || enhancedComponents.quality_realism.length < 5) {
      enhancedComponents.quality_realism = 'high quality, professional grade, sharp focus, 4K resolution';
    }

    // Format for each platform (Primary Variant - Safe/On-Brand)
    const platforms: PlatformType[] = ['midjourney', 'dalle', 'stable-diffusion', 'flux'];
    const formattedPrompts: Record<string, any> = {};

    for (const platform of platforms) {
      const formatted = platformFormatter.format(platform, enhancedComponents, {
        contentType: context.contentType,
        tone: context.tone,
        lengthMode: context.lengthMode || 'balanced'
      });

      const quality = qualityScorer.scorePrompt(enhancedComponents, formatted.prompt);

      console.log('QUALITY_DEBUG', { 
        platform: platform,
        completeness: quality.breakdown.completeness, 
        specificity: quality.breakdown.specificity, 
        coherence: quality.breakdown.coherence, 
        length: quality.breakdown.lengthOptimization, 
        overall: quality.overall, 
      }); 

      formattedPrompts[platform] = {
        prompt: formatted.prompt,
        negativePrompt: formatted.negativePrompt,
        parameters: formatted.parameters,
        qualityScore: quality.overall
      };
    }

    // Generate Variants (Point 8 - Multi-Variant Output)
    const variants: PromptVariant[] = [];
    
    // Helper to map keys
    const mapKeys = (prompts: Record<string, string>) => ({
        midjourney: prompts['midjourney'],
        dalle: prompts['dalle'],
        stableDiffusion: prompts['stable-diffusion'],
        flux: prompts['flux']
    });
    
    // Variant 1: Experimental / Creative
    // Uses 'rich' length mode and applies a freshness twist
    const creativeContext = { 
        ...context, 
        lengthMode: 'rich' as LengthMode,
        tone: 'creative' // Override tone for experimental variant
    };
    const creativePrompts: Record<string, string> = {};
    for (const p of platforms) creativePrompts[p] = platformFormatter.format(p, enhancedComponents, creativeContext).prompt;
    variants.push({ name: 'Variant B – Experimental/Artistic', prompts: mapKeys(creativePrompts) });

    // Variant 2: Minimal / Concise
    // Uses 'compact' length mode
    const minimalContext = { ...context, lengthMode: 'compact' as LengthMode };
    const minimalPrompts: Record<string, string> = {};
    for (const p of platforms) minimalPrompts[p] = platformFormatter.format(p, enhancedComponents, minimalContext).prompt;
    variants.push({ name: 'Variant C – Minimal/Conceptual', prompts: mapKeys(minimalPrompts) });

    // Add Primary as Variant A for completeness in UI if needed, though usually main display is separate
    const safePrompts: Record<string, string> = {};
    for (const p of platforms) safePrompts[p] = formattedPrompts[p].prompt;
    variants.unshift({ name: 'Variant A – Safe/On-Brand', prompts: mapKeys(safePrompts) });


    // Calculate metadata
    const aspectRatio = componentGenerator.determineAspectRatio({
      contentType: context.contentType,
      platform: 'midjourney',
      intent: context.intent
    });

    const complexity = componentGenerator.assessComplexity(enhancedComponents);

    // Get overall quality assessment (use Midjourney as reference)
    const midjourneyQuality = qualityScorer.scorePrompt(
      enhancedComponents,
      formattedPrompts['midjourney'].prompt
    );

    // Generate Master Prompt
    // Construct a UnifiedContext from available data
    if (!context.analysis) {
        throw new Error('Analysis is required for prompt generation');
    }

    const unifiedContext = {
      analysis: context.analysis,
      userOptions: {
          imageType: context.imageType || 'scene_illustration',
      },
      components: enhancedComponents,
    };
    
    const masterPrompt = buildMasterPrompt(unifiedContext as any);

    return {
      midjourney: {
        prompt: formattedPrompts['midjourney'].prompt,
        parameters: formattedPrompts['midjourney'].parameters,
        qualityScore: formattedPrompts['midjourney'].qualityScore
      },
      dalle: {
        prompt: formattedPrompts['dalle'].prompt,
        parameters: formattedPrompts['dalle'].parameters,
        qualityScore: formattedPrompts['dalle'].qualityScore
      },
      stableDiffusion: {
        prompt: formattedPrompts['stable-diffusion'].prompt,
        negativePrompt: formattedPrompts['stable-diffusion'].negativePrompt || '',
        parameters: formattedPrompts['stable-diffusion'].parameters,
        qualityScore: formattedPrompts['stable-diffusion'].qualityScore
      },
      flux: {
        prompt: formattedPrompts['flux'].prompt,
        parameters: formattedPrompts['flux'].parameters,
        qualityScore: formattedPrompts['flux'].qualityScore
      },
      masterPrompt,
      variants,
      debugInfo: {
          styleProfile: context.style || 'none',
          intent: context.intent || 'general',
          lengthMode: context.lengthMode || 'balanced',
          appliedRules: [
              context.style ? `Applied style: ${context.style}` : '',
              context.intent ? `Applied intent: ${context.intent}` : '',
              `Aspect Ratio: ${aspectRatio}`
          ].filter(Boolean)
      },
      metadata: {
        suggestedAspectRatio: aspectRatio,
        complexity,
        overallQualityRating: midjourneyQuality.rating,
        suggestions: midjourneyQuality.suggestions
      }
    };
  }

  // Keep existing functions for backward compatibility
  static generateAll(components: PromptComponents) {
    const context = {
        contentType: 'general',
        tone: 'professional',
        keywords: []
    };
    const enhanced = this.generateEnhancedPrompts(components, context);
    return {
        midjourney: enhanced.midjourney.prompt,
        dalle: enhanced.dalle.prompt,
        stableDiffusion: enhanced.stableDiffusion.prompt,
        flux: enhanced.flux.prompt
    };
  }
}

export function generateEnhancedPrompts(
  components: PromptComponents,
  context: {
    contentType: string;
    tone: string;
    keywords: string[];
    style?: BrandStyle;
    intent?: PromptIntent;
    lengthMode?: LengthMode;
    analysis?: UnifiedAnalysis;
    imageType?: ImageType;
    userOptions?: UserPromptOptions;
  }
): EnhancedPromptOutput {
  return PromptGenerator.generateEnhancedPrompts(components, context);
}
