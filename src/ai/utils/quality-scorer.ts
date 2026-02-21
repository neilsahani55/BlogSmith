/**
 * Automated prompt quality scoring system
 * Evaluates prompts on a 0-10 scale
 */

import { PromptComponents } from '../prompt-schema';

export interface QualityScore {
  overall: number; // 0-10
  breakdown: {
    completeness: number; // 0-1
    specificity: number; // 0-1
    coherence: number; // 0-1
    lengthOptimization: number; // 0-1
  };
  rating: 'Excellent' | 'Very Good' | 'Good' | 'Fair' | 'Needs Improvement';
  suggestions: string[];
}

export class QualityScorer {
  private readonly vagueTerm = [
    'nice', 'good', 'beautiful', 'interesting', 'thing',
    'stuff', 'various', 'some', 'many', 'few', 'great'
  ];

  private readonly qualityIndicators = [
    'high quality', '4k', '8k', 'professional', 'detailed',
    'sharp', 'crisp', 'clear', 'vibrant', 'rich', 'masterpiece'
  ];

  /**
   * Calculate overall quality score
   */
  scorePrompt(
    components: PromptComponents,
    formattedPrompt: string
  ): QualityScore {
    const breakdown = {
      completeness: this.scoreCompleteness(components),
      specificity: this.scoreSpecificity(components),
      coherence: this.scoreCoherence(components),
      lengthOptimization: this.scoreLengthOptimization(formattedPrompt)
    };

    // Weighted overall score
    const overall = (
      breakdown.completeness * 2.5 +
      breakdown.specificity * 3.5 +
      breakdown.coherence * 2.5 +
      breakdown.lengthOptimization * 1.5
    );

    const suggestions = this.generateSuggestions(breakdown, components, formattedPrompt);

    return {
      overall: Math.round(overall * 10) / 10,
      breakdown,
      rating: this.getRating(overall),
      suggestions
    };
  }

  /**
   * Score completeness (are all components present?)
   */
  private scoreCompleteness(components: PromptComponents): number {
    const requiredComponents = [
      'subject', 'environment', 'visual_style', 'lighting_color', 'quality_realism'
    ];

    const optionalComponents = [
      'action_context', 'mood_story', 'camera_composition', 'detail_texture'
    ];

    // Count filled required components
    const requiredFilled = requiredComponents.filter(key =>
      components[key as keyof PromptComponents] &&
      String(components[key as keyof PromptComponents]).trim().length > 5
    ).length;

    // Count filled optional components
    const optionalFilled = optionalComponents.filter(key =>
      components[key as keyof PromptComponents] &&
      String(components[key as keyof PromptComponents]).trim().length > 5
    ).length;

    const requiredScore = requiredFilled / requiredComponents.length;
    const optionalScore = optionalFilled / optionalComponents.length;

    // Weighted: 70% required, 30% optional
    return requiredScore * 0.7 + optionalScore * 0.3;
  }

  /**
   * Score specificity (concrete vs vague terms)
   */
  private scoreSpecificity(components: PromptComponents): number {
    const allText = Object.values(components)
      .filter(v => typeof v === 'string')
      .join(' ')
      .toLowerCase();

    const words = allText.split(/\s+/);

    if (words.length === 0) return 0;

    // Count vague terms (penalty)
    const vagueCount = words.filter(word => 
      this.vagueTerm.includes(word)
    ).length;

    // Count specific indicators (bonus)
    // - Long words (>8 chars) tend to be more specific
    const longWords = words.filter(word => word.length > 8).length;

    // Count quality indicators
    const qualityCount = this.qualityIndicators.filter(indicator =>
      allText.includes(indicator)
    ).length;

    // Calculate score
    const vaguePenalty = vagueCount / words.length;
    const specificBonus = Math.min(longWords / words.length, 0.3);
    const qualityBonus = Math.min(qualityCount * 0.1, 0.2);

    const score = 0.5 - vaguePenalty + specificBonus + qualityBonus;

    return Math.max(0, Math.min(1, score));
  }

  /**
   * Score coherence (no contradictions)
   */
  private scoreCoherence(components: PromptComponents): number {
    const contradictions: [string[], string[]][] = [
      [['bright', 'light', 'daylight'], ['dark', 'dim', 'shadow', 'night']],
      [['modern', 'contemporary'], ['vintage', 'antique', 'retro', 'old']],
      [['minimalist', 'simple', 'clean'], ['complex', 'ornate', 'busy', 'cluttered']],
      [['warm'], ['cool', 'cold', 'icy']],
      [['professional', 'formal'], ['amateur', 'casual', 'informal']],
      [['natural', 'organic'], ['artificial', 'synthetic', 'man-made']],
    ];

    const allText = Object.values(components)
      .filter(v => typeof v === 'string')
      .join(' ')
      .toLowerCase();

    let contradictionCount = 0;

    for (const [terms1, terms2] of contradictions) {
      const hasTerms1 = terms1.some(term => allText.includes(term));
      const hasTerms2 = terms2.some(term => allText.includes(term));

      if (hasTerms1 && hasTerms2) {
        contradictionCount++;
      }
    }

    // Score based on contradictions found
    if (contradictionCount === 0) return 1.0;
    if (contradictionCount === 1) return 0.7;
    if (contradictionCount === 2) return 0.4;
    return 0.2;
  }

  /**
   * Score length optimization
   */
  private scoreLengthOptimization(prompt: string): number {
    const length = prompt.length;

    // Optimal ranges based on platform best practices
    if (length >= 250 && length <= 650) {
      return 1.0; // Perfect
    } else if ((length >= 180 && length < 250) || (length > 650 && length <= 900)) {
      return 0.75; // Good
    } else if ((length >= 120 && length < 180) || (length > 900 && length <= 1200)) {
      return 0.5; // Acceptable
    } else {
      return 0.25; // Poor
    }
  }

  /**
   * Convert score to rating
   */
  private getRating(score: number): QualityScore['rating'] {
    if (score >= 9.0) return 'Excellent';
    if (score >= 7.5) return 'Very Good';
    if (score >= 6.0) return 'Good';
    if (score >= 4.5) return 'Fair';
    return 'Needs Improvement';
  }

  /**
   * Generate improvement suggestions
   */
  private generateSuggestions(
    breakdown: QualityScore['breakdown'],
    components: PromptComponents,
    prompt: string
  ): string[] {
    const suggestions: string[] = [];

    if (breakdown.completeness < 0.8) {
      suggestions.push(
        'Add more detail to key components (environment, style, or lighting)'
      );
    }

    if (breakdown.specificity < 0.5) {
      suggestions.push(
        'Replace vague terms like "nice" or "good" with specific descriptors'
      );
    }

    if (breakdown.coherence < 0.7) {
      suggestions.push(
        'Check for contradictory terms (e.g., "bright" and "dark" together)'
      );
    }

    const length = prompt.length;
    if (length < 150) {
      suggestions.push(
        'Prompt is too short. Add more descriptive details.'
      );
    } else if (length > 700) {
      suggestions.push(
        'Prompt might be too long. Consider condensing to key details.'
      );
    }

    if (suggestions.length === 0) {
      suggestions.push('Prompt quality is excellent! Ready to use.');
    }

    return suggestions;
  }
}

export const qualityScorer = new QualityScorer();
