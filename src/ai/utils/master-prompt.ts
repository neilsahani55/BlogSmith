import { UnifiedContext, UnifiedAnalysis, UserPromptOptions, PromptComponents, CustomColorTheme } from '../prompt-schema';

const COLOR_THEMES: Record<string, { description: string; moodHint: string }> = {
  light_neutral: { description: 'clean white and light gray background, dark text, subtle blue accents', moodHint: 'minimalist, professional, airy' },
  dark_saas: { description: 'deep slate or black background, white text, vibrant purple or blue primary buttons', moodHint: 'premium, modern, tech-focused' },
  warm_organic: { description: 'cream or beige background, earth tones, soft brown text, warm orange accents', moodHint: 'welcoming, natural, trustworthy' },
  cyber_blue: { description: 'dark background, neon cyan and electric blue highlights, futuristic feel', moodHint: 'energetic, futuristic, high-tech' },
  pastel_playful: { description: 'soft pastel background (mint, pink, or yellow), rounded shapes, friendly colors', moodHint: 'friendly, approachable, creative' },
  high_contrast: { description: 'stark black and white, bold typography, maximum legibility', moodHint: 'bold, clear, authoritative' },
};

function customThemeToText(theme?: CustomColorTheme): { description: string; moodHint: string } {
  if (!theme || !theme.stops?.length) return { description: '', moodHint: '' };

  const parts: string[] = [];
  const roleLabels: string[] = [];

  for (const stop of theme.stops) {
    const label = 
      stop.name && stop.hex 
        ? `${stop.name} (${stop.hex})` 
        : stop.name || stop.hex || '';

    if (!label) continue;

    if (stop.role) {
      roleLabels.push(`${stop.role}: ${label}`);
    } else {
      parts.push(label);
    }
  }

  const paletteLine = [
    roleLabels.length ? `background/roles – ${roleLabels.join(', ')}` : '',
    parts.length ? `additional accents – ${parts.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('; ');

  return {
    description: `a custom brand color palette with ${paletteLine}`,
    moodHint: theme.mainMood || 'cohesive and consistent',
  };
}

function getColorThemeText(opts: UserPromptOptions): {
  description: string;
  moodHint: string;
} {
  if (!opts.colorThemeMode || opts.colorThemeMode === 'auto') {
    return { description: '', moodHint: '' };
  }

  if (opts.colorThemeMode === 'preset' && opts.presetColorThemeId) {
    return COLOR_THEMES[opts.presetColorThemeId] || { description: '', moodHint: '' };
  }

  // Custom structured theme (Priority)
  if (opts.colorThemeMode === 'custom' && opts.customColorTheme && opts.customColorTheme.stops && opts.customColorTheme.stops.length > 0) {
      return customThemeToText(opts.customColorTheme);
  }

  // custom free text (Legacy or Fallback)
  if (opts.colorThemeMode === 'custom' && opts.customColorDescription) {
    return {
      description: opts.customColorDescription,
      moodHint: 'cohesive, consistent palette',
    };
  }

  return { description: '', moodHint: '' };
}

export function applyColorThemeToComponents(
  components: PromptComponents,
  opts: UserPromptOptions
): PromptComponents {
  const theme = getColorThemeText(opts);
  if (!theme.description) return components;

  const c = { ...components };
  c.lighting_color = `${c.lighting_color}. Use ${theme.description} with lighting that supports a ${theme.moodHint} feel.`.trim();
  c.mood_story = `${c.mood_story || ''} ${theme.moodHint}`.trim();
  return c;
}

function buildEditSteps(updateAnalysis: UnifiedAnalysis): string[] {
   const steps: string[] = [];
 
   if (updateAnalysis.mustUpdate) {
       for (const item of updateAnalysis.mustUpdate) {
         if (item.toLowerCase().includes('headline') || item.toLowerCase().includes('title')) {
           steps.push(
             'Replace the current main headline text so that it reflects the new message, while keeping font family and size similar.'
           );
         } else if (item.toLowerCase().includes('features') || item.toLowerCase().includes('sections')) {
           steps.push(
             'Update the feature cards/sections so they show the new features and labels, using the same card layout and spacing as the original.'
           );
         } else if (item.toLowerCase().includes('metrics') || item.toLowerCase().includes('numbers')) {
           steps.push(
             'Change any charts or KPI tiles so their titles and supporting icons match the new metrics topic, without changing their positions.'
           );
         } else {
           steps.push(
             `Adjust the visual content so it reflects: ${item}, while preserving core layout and brand style.`
           );
         }
       }
   }
 
   return steps;
}

export function buildMasterPrompt(ctx: UnifiedContext): string {
  const { analysis: a, components: c, userOptions: u } = ctx;
  const parts: string[] = [];

  // Branch for Update Mode
  if (a.screenshotMode === 'update_with_new_content') {
     const editSteps = buildEditSteps(a);

     // 1) Task definition
     parts.push(
       `EDIT THE EXISTING IMAGE, not create a new layout from scratch. Use the provided screenshot as the base and update it to match the new content, while preserving its overall structure and brand style.`
     );

     // 2) Old + new meaning
     if (a.oldSummary) parts.push(`Current image meaning: ${a.oldSummary}.`);
     if (a.newSummary) parts.push(`New content meaning: ${a.newSummary}.`);

     // 3) Screenshot context
     if (a.visualSummary) parts.push(`Existing visual and layout context: ${a.visualSummary}.`);
     if (a.layoutDescription) {
       parts.push(`Layout structure to keep: ${a.layoutDescription}.`);
     }
     if (a.uiElements?.length) {
       parts.push(`Key interface elements to preserve: ${a.uiElements.join(', ')}.`);
     }

     // 4) Preserve rules from mustPreserve
     if (a.mustPreserve && a.mustPreserve.length > 0) {
       parts.push(
         `PRESERVE the following aspects of the original image: ${a.mustPreserve.join('; ')}. Do not remove or drastically move these elements unless explicitly requested.`
       );
     }

     // Color Theme (Update Mode)
     if (u) {
        const theme = getColorThemeText(u);
        if (theme.description) {
            parts.push(
                `Apply a consistent color theme: ${theme.description}, keeping the palette ${theme.moodHint}.`
            );
        }
     }

     // 5) Concrete update instructions
     parts.push(`Apply the following visual updates so the image matches the new content:`);
     if (editSteps.length > 0) {
         for (const step of editSteps) {
           parts.push(`- ${step}`);
         }
     } else {
         parts.push(`- Update content and visuals to match the new meaning provided.`);
     }

     // 6) Image type & style
     const imageType = u?.imageType || 'ui_mockup';
     parts.push(
       `Image type: ${imageType}. Adapt the edits to match this category while keeping the base layout.`
     );
     if (a.brandStyle) {
       parts.push(
         `Maintain the existing brand style: ${a.brandStyle}, including color palette and general visual tone.`
       );
     }

     // 7) Constraints
     parts.push(
       `Do not introduce unrelated new UI sections, random icons, or change the overall page structure. Only update elements necessary to reflect the new content. Avoid generic stock imagery, disembodied hands, or low-detail visuals.`
     );

     // 8) Final guidance
     parts.push(
       `The final edited image should look as if a senior designer updated the existing design to the new messaging: same layout and brand, but with content, labels, and highlights fully aligned to the new text.`
     );

     return parts.join(' ').replace(/\s+/g, ' ').trim();
  }

  // 1) Overall brief
  parts.push(
    `Create a single, highly polished, production-ready ${u?.imageType || 'illustration'} that visually represents the combined meaning of both the written content and the text visible inside the screenshot.`
  );

  // 2) Text + OCR context
  parts.push(
    `Written and on-screen text context (deduplicated): ${a.contentSummary}.`
  );
  if (a.keyPoints?.length) {
    parts.push(
      `Key points to emphasize visually: ${a.keyPoints.join('; ')}.`
    );
  }
  parts.push(
    `Tone: ${a.tone || 'professional and clear'}. Intent: ${a.intent || 'general editorial illustration'}. Target audience: ${a.audience || 'the intended readers or users'}.`
  );

  // 3) Screenshot / layout and OCR usage
  if (a.visualSummary) {
    parts.push(`Screenshot visual context: ${a.visualSummary}.`);
  }
  if (a.layoutDescription) {
    parts.push(`Layout structure: ${a.layoutDescription}.`);
  }
  if (a.uiElements?.length) {
    parts.push(`Important UI or layout elements: ${a.uiElements.join(', ')}.`);
  }

  if (a.ocrText && a.ocrText.trim().length > 0) {
    parts.push(
      `Use the meaning of the text extracted from the screenshot (headlines, labels, key terms) to align the image with the real interface/content, but do not render long paragraphs of tiny, unreadable text. Only include essential labels or headings when they improve clarity.`
    );
    if (a.ocrKeyPoints?.length) {
      parts.push(`Essential labels to preserve/include: ${a.ocrKeyPoints.join(', ')}.`);
    }
  }

  // Handle Redesign Modes
  const mode = a.redesignMode || (a.keepStructure ? 'preserve_base' : 'full_reimagine');
  
  if (mode === 'preserve_base') {
    parts.push(
      `PRESERVE BASE LAYOUT: Keep the existing layout, relative positioning, and hierarchy exactly as implied by the screenshot. Only upgrade the visual style (colors, typography, polish). Do not move main elements.`
    );
  } else if (mode === 'light_redesign') {
    parts.push(
      `LIGHT REDESIGN: Keep the overall structure and flow similar to the original, but feel free to modernize spacing, alignment, and container styles to improve usability and aesthetics.`
    );
  } else {
    parts.push(
      `FULL REIMAGINE: You do not need to preserve the existing layout. Using the content and intent described, design the most effective composition from scratch.`
    );
  }

  if (a.layoutIntent) {
    parts.push(`Layout Strategy: ${a.layoutIntent}.`);
  }

  // 4) Visual goals & brand
  if (a.visualGoals || a.brandStyle) {
    parts.push(
      `Target visual direction: ${a.visualGoals || ''}${a.brandStyle ? `, aligned with a ${a.brandStyle} brand aesthetic` : ''}.`
    );
  }

  // Color Theme (New Creation Mode)
  if (u) {
    const theme = getColorThemeText(u);
    if (theme.description) {
      parts.push(
        `Apply a consistent color theme: ${theme.description}, keeping the palette ${theme.moodHint}.`
      );
    }
  }

  if (a.alignmentNotes) {
    parts.push(
      `Specific improvements vs the current screenshot: ${a.alignmentNotes}.`
    );
  }

  // 5) 10-part visual spec (components)
  parts.push(`Core visual specification:`);
  parts.push(`- Subject and main focus: ${c.subject}.`);
  if (c.action_context) {
    parts.push(`- Action and narrative context: ${c.action_context}.`);
  }
  parts.push(`- Environment and setting: ${c.environment}.`);
  parts.push(`- Mood and story to convey: ${c.mood_story}.`);
  parts.push(`- Visual style and medium: ${c.visual_style}.`);
  parts.push(`- Lighting and color treatment: ${c.lighting_color}.`);
  parts.push(`- Camera, composition, and framing: ${c.camera_composition}.`);
  parts.push(`- Details and textures to emphasize: ${c.detail_texture}.`);
  parts.push(`- Quality and realism expectations: ${c.quality_realism}.`);

  // 6) Image type and composition constraints
  if (u?.imageType) {
      parts.push(
          `Image type requested: ${u.imageType}. Adapt composition, abstraction level, and information density to match this category.`
      );
  }
  
  const ar = u?.aspectPreference || a.aspectRatioSuggestion;
  if (ar) {
    parts.push(
      `Preferred aspect ratio: ${ar}. Ensure the composition remains strong and readable even when cropped for common uses (blog headers, social thumbnails, mobile screens).`
    );
  }

  // 7) Negative constraints
  if (c.negative_constraints) {
    parts.push(
      `Absolutely avoid: ${c.negative_constraints}.`
    );
  }
  parts.push(
    `In addition, avoid generic-looking stock imagery, low contrast, messy backgrounds, illegible text, exaggerated artifacts, or tool UI chrome (no design tool panels, cursors, etc.).`
  );

  // 8) Final guidance
  parts.push(
    `The final image should look as if it was art-directed by a senior designer: clear visual hierarchy, a strong focal point, consistent styling, and immediate legibility at first glance.`
  );
  parts.push(
    `Do not describe how to generate the image; instead, behave as if you are the rendering engine producing this image.`
  );

  return parts.join(' ').replace(/\s+/g, ' ').trim();
}
