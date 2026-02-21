import { ImageType } from '../prompt-schema';
import { PromptComponents } from '../prompt-schema';

export function applyImageTypeBlueprint(
  base: PromptComponents,
  imageType: ImageType
): PromptComponents {
  const c = { ...base };

  switch (imageType) {
    case 'infographic':
      c.subject = `clean, information-dense infographic about ${c.subject}`;
      c.environment = `flat 2D layout with clear sections, titles, and icons, optimized for readability`;
      c.visual_style = `flat vector design, modern data visualization style`;
      c.camera_composition = `straight-on view, no perspective, balanced layout`;
      c.detail_texture = `crisp typography, clear labels, consistent icon set, simple color-coded sections`;
      c.negative_constraints += `, no photorealistic people, no complex real-world background, no 3D rendering, avoid cluttered backgrounds`;
      break;

    case 'character':
      c.subject = `full-body character: ${c.subject}`;
      c.environment = c.environment || `simple background that does not distract from the character`;
      c.visual_style = c.visual_style || `highly detailed character concept art`;
      c.camera_composition = `3/4 view, full body, centered composition`;
      c.detail_texture = `facial expression, clothing materials, small accessories, consistent proportions`;
      c.negative_constraints += `, no flat infographic style, no data charts, avoid extra limbs, distorted anatomy, inconsistent face between shots`;
      break;

    case 'abstract_visual':
      c.subject = `abstract visual metaphor for ${c.subject}`;
      c.environment = `minimal background with geometric shapes and gradients`;
      c.visual_style = c.visual_style || `abstract illustration, soft gradients, modern design`;
      c.camera_composition = `graphic, top-down or flat composition`;
      c.detail_texture = `smooth gradients, subtle texture, clear focal shape`;
      c.negative_constraints += `, no literal screenshots, no text-heavy UI layouts, no literal human faces, no realistic objects unless they support the metaphor`;
      break;

    case 'ui_mockup':
      c.subject = `high-fidelity UI mockup for ${c.subject}`;
      c.environment = `app screen or dashboard layout on a clean device frame`;
      c.visual_style = c.visual_style || `modern SaaS product UI, flat, clean, consistent spacing`;
      c.camera_composition = `straight-on view of the screen, slight perspective allowed`;
      c.detail_texture = `legible text blocks, consistent spacing, clear hierarchy, properly aligned components`;
      c.negative_constraints += `, no hand-drawn elements, no fake design tool chrome, no unreadable tiny text`;
      break;

    case 'scene_illustration':
      c.subject = `a full narrative scene showing: ${c.subject}`;
      c.visual_style = c.visual_style || `digital illustration, vibrant colors, expressive lighting`;
      c.camera_composition = c.camera_composition || `cinematic framing, rule of thirds, dynamic angle`;
      c.detail_texture = `atmospheric elements, environmental storytelling details`;
      break;

    case 'product_render':
      c.subject = `photorealistic studio render of ${c.subject}`;
      c.environment = `professional studio setting with controlled lighting`;
      c.visual_style = `high-end product photography, commercial advertising style`;
      c.camera_composition = `hero shot, slightly elevated angle, shallow depth of field`;
      c.detail_texture = `material properties, reflections, surface imperfections, brand logos`;
      c.lighting_color = `softbox lighting, rim lights, clean highlights`;
      break;

    case 'icon_or_sticker':
      c.subject = `single vector icon or sticker of ${c.subject}`;
      c.environment = `plain white or transparent background`;
      c.visual_style = `flat design, thick outlines, bold colors, sticker art style`;
      c.camera_composition = `centered, isolated subject, no cropping`;
      c.detail_texture = `clean lines, simple shapes, vector precision`;
      c.negative_constraints += `, no background elements, no noise, no complexity`;
      break;
    
    case 'data_viz':
        c.subject = `data visualization chart representing ${c.subject}`;
        c.environment = `clean dashboard background or white paper background`;
        c.visual_style = `Tufte-style minimalist data viz, precise geometry`;
        c.camera_composition = `flat, 2D straight-on`;
        c.detail_texture = `precise grid lines, clear data points, legend`;
        break;

    default:
      break;
  }

  // Basic cleanup
  c.negative_constraints = c.negative_constraints.trim().replace(/^,/, '').trim();

  return c;
}
