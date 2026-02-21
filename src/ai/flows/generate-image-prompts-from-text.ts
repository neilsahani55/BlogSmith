'use server';

/**
 * @fileOverview Generates image prompts from blog text, including aspect ratio suggestions.
 *
 * - generateImagePromptsFromText - A function that generates image prompts from text.
 * - GenerateImagePromptsFromTextInput - The input type for the generateImagePromptsFromText function.
 * - GenerateImagePromptsFromTextOutput - The return type for the generateImagePromptsFromText function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { PromptComponentsSchema, ImageType, UnifiedAnalysis, UserPromptOptions } from '@/ai/prompt-schema';
import { generateEnhancedPrompts } from '@/ai/prompt-generator';
import { BrandStyle } from '@/ai/utils/style-profiles';
import { PromptIntent } from '@/ai/utils/intent-patterns';
import { LengthMode } from '@/ai/prompt-schema';
import { UnifiedContext } from '@/ai/prompt-schema';
import { buildMasterPrompt, applyColorThemeToComponents } from '@/ai/utils/master-prompt';
import { applyImageTypeBlueprint } from '@/ai/utils/image-type-blueprints';
import { detectAndResolveConflicts } from '@/ai/utils/conflict-resolver';
import { generateSanityPreview } from '@/ai/utils/sanity-preview';
import { analyzeAndSelectTheme } from '@/ai/utils/smart-theme-engine';

const GenerateImagePromptsFromTextInputSchema = z.object({
  blogText: z.string().describe('The blog text to generate image prompts from.'),
  contentType: z.string().optional(),
  targetPlatform: z.enum(['midjourney', 'dalle', 'stable-diffusion', 'flux']).optional(),
  style: z.string().optional().describe('Brand style preset (e.g. modernSaaS)'),
  intent: z.string().optional().describe('Purpose intent (e.g. blog_hero)'),
  lengthMode: z.enum(['compact', 'balanced', 'rich']).optional(),
  model: z.string().optional().describe('The AI model to use for generation'),
  imageType: z.enum([
    'character', 
    'infographic', 
    'ui_mockup', 
    'scene_illustration', 
    'abstract_visual', 
    'product_render', 
    'icon_or_sticker', 
    'data_viz'
  ]).optional().describe('The specific type of image to generate'),
  colorThemeMode: z.enum(['auto', 'preset', 'custom']).optional(),
  presetColorThemeId: z.enum(['light_neutral', 'dark_saas', 'warm_organic', 'cyber_blue', 'pastel_playful', 'high_contrast']).optional(),
  customColorDescription: z.string().optional(),
  customColorTheme: z.any().optional()
});
export type GenerateImagePromptsFromTextInput = z.infer<
  typeof GenerateImagePromptsFromTextInputSchema
>;

const GenerateImagePromptsFromTextOutputSchema = z.object({
  imagePrompt: z.string().describe('The generated image prompt (default/fallback).'),
  promptComponents: PromptComponentsSchema.describe('Structured prompt components.'),
  detailedPrompts: z.record(z.string()).describe('Platform-specific prompts keyed by platform name.'),
  masterPrompt: z.string().describe('Universal, platform-agnostic master prompt.'),
  aspectRatioSuggestions: z
    .array(z.string())
    .describe('The suggested aspect ratios (e.g., 1:1, 16:9, 9:16).'),
  qualityMetrics: z.object({
    overallScore: z.number(),
    rating: z.string(),
    suggestions: z.array(z.string()),
    suggestedAspectRatio: z.string()
  }).optional(),
  variants: z.array(z.object({
      name: z.string(),
      prompts: z.object({
          midjourney: z.string(),
          dalle: z.string(),
          stableDiffusion: z.string(),
          flux: z.string()
      })
  })).optional(),
  debugInfo: z.object({
      styleProfile: z.string(),
      intent: z.string(),
      lengthMode: z.string(),
      appliedRules: z.array(z.string()),
      sanityPreview: z.string().optional()
  }).optional()
});
export type GenerateImagePromptsFromTextOutput = z.infer<
  typeof GenerateImagePromptsFromTextOutputSchema
>;

export async function generateImagePromptsFromText(
  input: GenerateImagePromptsFromTextInput
): Promise<GenerateImagePromptsFromTextOutput> {
  return generateImagePromptsFromTextFlow(input);
}

function deriveSubjectFromText(textSummary: string, imageType?: ImageType): string {
  if (!imageType) return textSummary;
  
  switch (imageType) {
    case 'character':
      return `a single, clearly defined character that represents: ${textSummary}`;
    case 'infographic':
      return `key metrics and concepts about: ${textSummary}`;
    case 'scene_illustration':
      return `a full scene that shows: ${textSummary}`;
    case 'abstract_visual':
      return `an abstract visual metaphor for: ${textSummary}`;
    case 'ui_mockup':
        return `a digital interface layout showing: ${textSummary}`;
    default:
      return textSummary;
  }
}

function getModelConfig(modelName?: string, defaultTemp = 0.7) {
  if (modelName && modelName.includes('kimi-k2-instruct')) {
    return {
      temperature: 0.6,
      topP: 0.9,
      maxOutputTokens: 4096,
    };
  }
  if (modelName && modelName.includes('deepseek-v3.2')) {
    return {
      temperature: 1,
      topP: 0.95,
      maxOutputTokens: 8192,
      extra_body: { chat_template_kwargs: { thinking: true } }
    };
  }
  return { temperature: defaultTemp };
}

const prompt = ai.definePrompt({
  name: 'generateImagePromptsFromTextPrompt',
  input: { schema: GenerateImagePromptsFromTextInputSchema },
  output: {
    format: 'json',
    schema: z.object({
      unifiedAnalysis: z.object({
        userText: z.string().optional(),
        ocrText: z.string().optional(),
        combinedText: z.string(),
        contentSummary: z.string(),
        keyPoints: z.array(z.string()),
        tone: z.string(),
        intent: z.string(),
        audience: z.string(),
        visualSummary: z.string(),
        layoutDescription: z.string(),
        uiElements: z.array(z.string()),
        keepStructure: z.boolean(),
        verdict: z.enum(['perfect', 'needs_edit']),
        alignmentNotes: z.string(),
        visualGoals: z.string(),
        brandStyle: z.string(),
        aspectRatioSuggestion: z.string(),
        visual_anchor: z.string().optional().describe('1-2 sentences that describe a single concrete scene you could draw.'),
        alt_anchors: z.array(z.object({
            anchor: z.string(),
            type: z.string()
        })).optional().describe('2-3 alternative visual ideas (scene, character, infographic, abstract) tagged by imageType.'),
      }),
      promptComponents: PromptComponentsSchema,
      aspectRatioSuggestions: z.array(z.string()),
      sanity_preview: z.string().optional()
    })
  },
  prompt: `You are a senior creative director and AI prompt engineer.
Your job is to turn mixed input (text + optional UI screenshot text) into a fully specified, industry-level image brief.

**Step 1: Visual Anchor (Crucial)**
Before generating components, you MUST create a "visual_anchor":
- 1–2 sentences that describe a SINGLE concrete scene you could draw.
- This lifts the prompt from abstract theme words to a clear mental image.
- Create 2-3 "alt_anchors" for variety (e.g., one character-focused, one abstract, one scene-based).

**Step 2: Component Generation**
Using the chosen visual_anchor as the seed, create the 10-part visual specification.
- Always think in terms of one single image.
- All descriptions must be visually concrete.
- Avoid vague adjectives like “nice”, “good”, “beautiful”.

**Step 3: Image Type Rules & Visual Concept Logic**
Always respect imageType (e.g., “infographic”, “character”, “ui_mockup”, “abstract_visual”):
- Infographic: No photorealistic people.
- Character: No charts/data.
- Abstract: No literal screenshots.

**CRITICAL: File Management / Cloud / Workspace Themes**
If the topic involves "files", "cloud storage", "folders", "data management":
- **Strong Central Metaphor**: Use a sleek laptop screen, dashboard, or abstract grid.
- **Environment**: Modern SaaS UI or digital workspace.
- **Mood**: Trustworthy, premium, clean.
- **FORBIDDEN**: Do NOT use human hands reaching for folders, cheesy holograms, or generic stock imagery.
- **Subject Template**: Instead of "hand holding folder", use "high-end 3D render of a glowing file folder icon emerging from a sleek laptop screen, surrounded by floating document icons in a modern teal/navy palette".

**Step 4: Output**
Output strictly in JSON matching the schema.

Input Context:
Blog Text: {{{blogText}}}
Image Type: {{imageType}}
`,
});

const generateImagePromptsFromTextFlow = ai.defineFlow(
  {
    name: 'generateImagePromptsFromTextFlow',
    inputSchema: GenerateImagePromptsFromTextInputSchema,
    outputSchema: GenerateImagePromptsFromTextOutputSchema,
  },
  async input => {
    // Step 1: Session prompting with Gemini
    let { output } = await prompt(input, {
      model: input.model || undefined,
      config: getModelConfig(input.model, 0.7)
    });
    if (!output) throw new Error("Failed to generate prompt components");

    // Conflict Resolution
    output.promptComponents = await detectAndResolveConflicts(output.promptComponents);

    // Step 2: Extract context from text analysis
    const userOptions: UserPromptOptions = {
          imageType: input.imageType as ImageType,
          stylePreference: input.style,
          colorThemeMode: input.colorThemeMode as any,
          presetColorThemeId: input.presetColorThemeId as any,
          customColorDescription: input.customColorDescription,
          customColorTheme: input.customColorTheme
    };

    // Auto-Theme Logic: If mode is auto/undefined, analyze content to pick a theme
    if (!userOptions.colorThemeMode || userOptions.colorThemeMode === 'auto') {
        const autoTheme = analyzeAndSelectTheme(output.unifiedAnalysis);
        userOptions.colorThemeMode = 'custom';
        userOptions.customColorTheme = autoTheme;
        userOptions.customColorDescription = `Auto-generated theme: ${autoTheme.label}`;
    }

    // Apply Image Type Blueprint
    if (userOptions.imageType) {
        output.promptComponents = applyImageTypeBlueprint(output.promptComponents, userOptions.imageType);
    }
    
    // Apply Color Theme
    output.promptComponents = applyColorThemeToComponents(output.promptComponents, userOptions);

    const generationContext = {
        contentType: input.contentType || output.unifiedAnalysis.intent, // Use intent as fallback
        tone: output.unifiedAnalysis.tone,
        keywords: output.unifiedAnalysis.keyPoints,
        style: input.style as BrandStyle,
        intent: input.intent as PromptIntent,
        lengthMode: input.lengthMode as LengthMode,
        imageType: input.imageType as ImageType,
        analysis: output.unifiedAnalysis as UnifiedAnalysis,
        userOptions: userOptions
    };

    // Step 3: Generate enhanced prompts with quality scoring
    const enhancedOutput = generateEnhancedPrompts(output.promptComponents, generationContext);

    // Override master prompt with the new robust builder
    let masterPrompt = enhancedOutput.masterPrompt;

    // Sanity Preview & Auto-Correction
    let sanityPreview = await generateSanityPreview(masterPrompt);
    let wasAutoCorrected = false;

    if (sanityPreview && sanityPreview.includes('STOCK-LIKE')) {
        // Auto-adjust components to fix stock-like issues
        output.promptComponents.subject = "high-end 3D render of a glowing file folder icon emerging from a sleek laptop screen, surrounded by floating document and spreadsheet icons in a modern teal and navy color palette";
        output.promptComponents.environment = "modern SaaS UI interface with clean lines and deep blue background";
        output.promptComponents.negative_constraints = (output.promptComponents.negative_constraints || "") + ", human hands, stock photo, cheesy holograms, disembodied body parts";
        
        // Rebuild prompt
        const correctedOutput = generateEnhancedPrompts(output.promptComponents, generationContext);
        masterPrompt = correctedOutput.masterPrompt; // Override master prompt
        
        // Update specific platform prompts if needed, or just rely on master prompt being better
        // We'll update the detailed prompts map to reflect the correction
        enhancedOutput.midjourney.prompt = correctedOutput.midjourney.prompt;
        enhancedOutput.dalle.prompt = correctedOutput.dalle.prompt;
        enhancedOutput.stableDiffusion.prompt = correctedOutput.stableDiffusion.prompt;
        enhancedOutput.flux.prompt = correctedOutput.flux.prompt;

        sanityPreview += " [AUTO-CORRECTED: Replaced generic subject with premium SaaS 3D render]";
        wasAutoCorrected = true;
    }

    // Map to output format
    const detailedPrompts = {
        midjourney: enhancedOutput.midjourney.prompt,
        dalle: enhancedOutput.dalle.prompt,
        stableDiffusion: enhancedOutput.stableDiffusion.prompt,
        flux: enhancedOutput.flux.prompt
    };

    const imagePrompt = detailedPrompts.midjourney; // Default to Midjourney for backward compatibility

    return {
      imagePrompt,
      promptComponents: output.promptComponents,
      detailedPrompts,
      masterPrompt, 
      aspectRatioSuggestions: output.aspectRatioSuggestions,
      qualityMetrics: {
        overallScore: enhancedOutput.midjourney.qualityScore,
        rating: enhancedOutput.metadata.overallQualityRating,
        suggestions: enhancedOutput.metadata.suggestions,
        suggestedAspectRatio: enhancedOutput.metadata.suggestedAspectRatio
      },
      variants: enhancedOutput.variants,
      debugInfo: {
          sanityPreview, // Add to debug info
          styleProfile: enhancedOutput.debugInfo?.styleProfile || "default",
          intent: enhancedOutput.debugInfo?.intent || "general",
          lengthMode: enhancedOutput.debugInfo?.lengthMode || "default",
          appliedRules: enhancedOutput.debugInfo?.appliedRules || []
      }
    };
  }
);

// Helper functions
async function inferContentType(text: string): Promise<string> {
  // Simple inference logic
  const lowerText = text.toLowerCase();
  
  if (lowerText.includes('blog') || lowerText.includes('article')) {
    return 'blog_post';
  }
  if (lowerText.includes('product') || lowerText.includes('ecommerce')) {
    return 'product';
  }
  if (lowerText.includes('social media') || lowerText.includes('instagram')) {
    return 'social_media';
  }
  if (lowerText.includes('corporate') || lowerText.includes('professional')) {
    return 'corporate';
  }
  
  return 'general';
}

async function analyzeTone(text: string): Promise<string> {
  // Can be enhanced with Gemini call
  const lowerText = text.toLowerCase();
  
  if (lowerText.includes('professional') || lowerText.includes('corporate')) {
    return 'professional';
  }
  if (lowerText.includes('friendly') || lowerText.includes('casual')) {
    return 'friendly';
  }
  if (lowerText.includes('creative') || lowerText.includes('artistic')) {
    return 'creative';
  }
  
  return 'neutral';
}

async function extractKeywords(text: string): Promise<string[]> {
  // Simple keyword extraction (can be enhanced with NLP)
  const words = text.toLowerCase().split(/\s+/);
  const stopWords = new Set(['the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'but']);
  
  return words
    .filter(word => word.length > 3 && !stopWords.has(word))
    .slice(0, 10);
}
