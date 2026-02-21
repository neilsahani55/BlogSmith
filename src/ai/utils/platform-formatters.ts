/**
 * Enhanced platform-specific prompt formatters
 * Optimized for Midjourney, DALL-E, Stable Diffusion, Flux
 */

import { PromptComponents, LengthMode } from '../prompt-schema';
import { componentGenerator } from './component-generators';

export type PlatformType = 'midjourney' | 'dalle' | 'stable-diffusion' | 'flux';

export interface FormattedPrompt {
  prompt: string;
  negativePrompt?: string;
  parameters: Record<string, any>;
  estimatedTokens: number;
}

export class PlatformFormatter {
  /**
   * Format for Midjourney v6/v7
   * Optimized: Short, high-signal phrases with parameters
   */
  formatMidjourney(
    components: PromptComponents,
    context: {
      contentType: string;
      tone: string;
      lengthMode?: LengthMode;
    }
  ): FormattedPrompt {
    // Extract first phrase from each component (before first comma/period)
    const extractPhrase = (text: string): string => {
      if (!text) return '';
      // Aggressive compression for Midjourney (comma-separated tags are better)
      return text.split(/[,.]/, 1)[0].trim()
                 .replace(/\b(very|extremely|highly|super|a|an|the)\b/g, '') // Strip articles too
                 .trim();
    };
    
    let parts: string[] = [];

    if (context.lengthMode === 'rich') {
       // Include full text for rich mode but still clean up
       parts = [
        components.subject,
        components.visual_style,
        components.environment,
        components.mood_story,
        components.lighting_color,
        components.camera_composition,
        components.detail_texture,
      ].filter(Boolean);
    } else {
       // Default balanced/compact logic - Optimized for Midjourney's tag preference
       parts = [
        components.subject, // Keep full subject
        extractPhrase(components.visual_style),
        extractPhrase(components.environment),
        extractPhrase(components.mood_story),
        extractPhrase(components.lighting_color),
        extractPhrase(components.camera_composition),
        extractPhrase(components.detail_texture),
      ].filter(Boolean);
    }
    
    // Join with commas for MJ
    const prompt = parts.join(', ');
    
    // Dynamic parameters
    const aspectRatio = componentGenerator.determineAspectRatio({
      contentType: context.contentType,
      platform: 'midjourney'
    });
    
    const stylize = componentGenerator.determineStylizeLevel({
      visualStyle: components.visual_style,
      mood: components.mood_story,
      contentType: context.contentType
    });
    
    const parameters = {
      quality: 2,
      stylize,
      aspectRatio,
      version: '6.0'
    };
    
    const formattedPrompt = `${prompt} --ar ${aspectRatio} --q 2 --s ${stylize} --v 6.0`;
    
    return {
      prompt: formattedPrompt,
      parameters,
      estimatedTokens: this.estimateTokens(formattedPrompt)
    };
  }

  /**
   * Format for DALL-E 3
   * Optimized: Natural language paragraphs
   */
  formatDALLE(
    components: PromptComponents,
    context: {
      contentType: string;
      tone: string;
      lengthMode?: LengthMode;
    }
  ): FormattedPrompt {
    // Build natural language description
    const sentences: string[] = [];
    
    // Sentence 1: Subject and environment
    sentences.push(
      `${components.subject} in ${components.environment}.`
    );
    
    // Sentence 2: Action and mood
    if (components.action_context && components.mood_story) {
      sentences.push(
        `${components.action_context}. The scene has ${components.mood_story}.`
      );
    }
    
    // Sentence 3: Visual style and lighting
    sentences.push(
      `Visual style: ${components.visual_style}. Lighting: ${components.lighting_color}.`
    );
    
    // Sentence 4: Composition and quality
    sentences.push(
      `Composition: ${components.camera_composition}. ${components.quality_realism}.`
    );
    
    let prompt = sentences.join(' ').replace(/\s+/g, ' ').trim();
    
    // Compact mode for DALL-E (Strip filler words)
    if (context.lengthMode === 'compact') {
      prompt = prompt.replace(/\b(The scene has|Visual style:|Lighting:|Composition:)\b/g, '')
                     .replace(/\s+/g, ' ').trim();
    }

    return {
      prompt,
      parameters: {
        size: '1024x1024',
        quality: 'hd',
        style: 'natural'
      },
      estimatedTokens: this.estimateTokens(prompt)
    };
  }

  /**
   * Format for Stable Diffusion
   * Optimized: Weighted keywords with emphasis
   */
  formatStableDiffusion(
    components: PromptComponents,
    context: {
      contentType: string;
      tone: string;
      lengthMode?: LengthMode;
    }
  ): FormattedPrompt {
    // Build weighted keyword list
    const keywords: string[] = [
      `(${components.subject}:1.3)`, // High weight for subject
      components.action_context,
      components.environment,
      components.mood_story,
      components.visual_style,
      components.lighting_color,
      components.camera_composition,
      components.detail_texture,
      `(${components.quality_realism}:1.2)` // High weight for quality
    ].filter(Boolean);
    
    // Filter for compact mode
    let filteredKeywords = keywords;
    if (context.lengthMode === 'compact') {
      filteredKeywords = keywords.map(k => k.replace(/detailed|ultra|hyper/g, '').trim()).filter(k => k.length > 3);
    }

    const prompt = filteredKeywords.join(', ');
    
    // Generate negative prompt
    const negativePrompt = componentGenerator.generateNegativePrompts({
      visualStyle: components.visual_style,
      mood: components.mood_story,
      contentType: context.contentType,
      tone: context.tone
    });
    
    return {
      prompt,
      negativePrompt,
      parameters: {
        steps: 50,
        cfgScale: 7.5,
        sampler: 'DPM++ 2M Karras'
      },
      estimatedTokens: this.estimateTokens(prompt + ' ' + negativePrompt)
    };
  }

  /**
   * Format for Flux
   * Optimized: Concise natural language
   */
  formatFlux(
    components: PromptComponents,
    context: {
      contentType: string;
      tone: string;
      lengthMode?: LengthMode;
    }
  ): FormattedPrompt {
    // Build concise description
    const parts: string[] = [
      `${components.subject} ${components.action_context}`,
      `in ${components.environment}.`,
      `${components.visual_style}.`,
      `${components.lighting_color}.`,
      `${components.camera_composition}.`,
      `${components.quality_realism}.`
    ].filter(Boolean);
    
    let prompt = parts.join(' ').replace(/\s+/g, ' ').trim();
    
    if (context.lengthMode === 'rich') {
        prompt += ` Highly detailed, 8k resolution, cinematic masterpiece.`;
    }

    return {
      prompt,
      parameters: {},
      estimatedTokens: this.estimateTokens(prompt)
    };
  }

  /**
   * Estimate token count for prompt
   */
  private estimateTokens(text: string): number {
    // Rough estimation: ~4 characters per token
    return Math.ceil(text.length / 4);
  }

  /**
   * Main formatting method - routes to appropriate formatter
   */
  format(
    platform: PlatformType,
    components: PromptComponents,
    context: {
      contentType: string;
      tone: string;
      lengthMode?: LengthMode;
    }
  ): FormattedPrompt {
    switch (platform) {
      case 'midjourney':
        return this.formatMidjourney(components, context);
      case 'dalle':
        return this.formatDALLE(components, context);
      case 'stable-diffusion':
        return this.formatStableDiffusion(components, context);
      case 'flux':
        return this.formatFlux(components, context);
      default:
        return this.formatMidjourney(components, context);
    }
  }
}

export const platformFormatter = new PlatformFormatter();
