import { NextRequest, NextResponse } from 'next/server';
import { styleProfiles, BrandStyle } from '@/ai/utils/style-profiles';

const FLUX_KEY = process.env.NVIDIA_API_KEY_FLUX;
const SD35_KEY = process.env.NVIDIA_API_KEY_SD35;

// Direct endpoints for NVIDIA hosted models
// Note: Using flux.1-dev (verified) and stable-diffusion-3-medium
const FLUX_URL = 'https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-dev';
const SD_URL = 'https://ai.api.nvidia.com/v1/genai/stabilityai/stable-diffusion-3-medium';

// Base negative prompt for SD3 to prevent generic stock look
const SD_BASE_NEGATIVE = "stock photo, watermark, amateur, blurry, distorted, low quality, grainy, text, signature, frame, border, disembodied hands, messy background";

type ModelId = 'flux' | 'sd35';

interface GenerateImageBody {
  model: ModelId;
  prompt: string;
  negativePrompt?: string;
  aspectRatio?: '16:9' | '1:1' | '9:16';
  seed?: number;
  stylePreset?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GenerateImageBody;
    const { model, prompt, negativePrompt, aspectRatio = '16:9', seed, stylePreset } = body;

    if (!prompt || !model) {
      return NextResponse.json(
        { error: 'model and prompt are required' },
        { status: 400 }
      );
    }

    const { url, key, payload } = buildNimRequest(model, {
      prompt,
      negativePrompt,
      aspectRatio,
      seed,
      stylePreset,
    });
    
    if (!key) {
        return NextResponse.json(
            { error: `API key for model ${model} is not configured` },
            { status: 500 }
        );
    }

    console.log(`Sending request to ${url} for model ${model}`);

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("NVIDIA NIM Error:", res.status, errText);
      return NextResponse.json(
        { error: 'NVIDIA NIM error', details: errText, status: res.status },
        { status: 502 }
      );
    }

    const responseText = await res.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      console.error("Failed to parse JSON response:", responseText.slice(0, 200));
      return NextResponse.json(
        { error: 'Invalid JSON response from model provider', details: responseText.slice(0, 200) },
        { status: 502 }
      );
    }
    
    // Handle different response formats
    // Flux/SD3.5 on ai.api.nvidia.com often return { artifacts: [{ base64: "..." }] }
    // or { data: [{ url: "..." }] } depending on the exact backend.
    
    let imageUrl = null;
    let base64 = null;

    if (data.artifacts && data.artifacts.length > 0) {
      base64 = data.artifacts[0].base64;
    } else if (data.data && data.data.length > 0) {
      imageUrl = data.data[0].url;
      base64 = data.data[0].b64_json;
    } else if (data.image) {
      // Direct base64 image response (seen with SD3 Medium)
      base64 = data.image;
    }

    // Sometimes data.image is an object with base64/url inside
    if (data.image && typeof data.image === 'object') {
        if (data.image.base64) base64 = data.image.base64;
        if (data.image.url) imageUrl = data.image.url;
    }

    if (!imageUrl && !base64) {
      console.error("Unexpected response structure:", JSON.stringify(data).slice(0, 200));
      return NextResponse.json(
        { error: 'No image returned from model', response: data },
        { status: 500 }
      );
    }

    // Ensure base64 has the correct data URI prefix
    if (base64 && !base64.startsWith('data:image/')) {
      // Detect simple magic numbers for JPEG vs PNG
      const isPng = base64.startsWith('iVBORw0KGgo');
      const mimeType = isPng ? 'image/png' : 'image/jpeg'; // Default to jpeg for Flux/SD3
      base64 = `data:${mimeType};base64,${base64}`;
    }

    return NextResponse.json(
      {
        model,
        prompt,
        params: { aspectRatio, seed },
        image: { url: imageUrl, base64 },
      },
      { status: 200 }
    );
  } catch (err: any) {
    console.error("API Route Error:", err);
    return NextResponse.json(
      { error: 'Unexpected error', details: String(err) },
      { status: 500 }
    );
  }
}

function buildNimRequest(
  model: ModelId,
  opts: { prompt: string; negativePrompt?: string; aspectRatio: string; seed?: number; stylePreset?: string }
) {
  // Get style-specific negative prompts
  let styleNegatives = "";
  if (opts.stylePreset && styleProfiles[opts.stylePreset as BrandStyle]) {
    styleNegatives = styleProfiles[opts.stylePreset as BrandStyle].negativePrompts.join(", ");
  }

  // Calculate dimensions based on aspect ratio
  // Flux Dev on NIM has strict resolution support. 
  // Verified working: 1024x1024, 1344x768, 768x1344
  const { width, height } = aspectRatioToDims(opts.aspectRatio);

  if (model === 'flux') {
    return {
      url: FLUX_URL,
      key: FLUX_KEY,
      payload: {
        prompt: opts.prompt,
        width,
        height,
        steps: 30, // Flux Dev optimal steps (30)
        seed: opts.seed,
        // Flux Dev doesn't typically take a negative prompt in the main payload structure for NIM 
        // unless via specific parameters, but we rely on the prompt engineering for Flux.
      },
    };
  }

  // Stable Diffusion 3 Medium (fallback for 3.5)
  // Combine user negative prompt, style negatives, and base negatives
  const combinedNegative = [
    opts.negativePrompt,
    styleNegatives,
    SD_BASE_NEGATIVE
  ].filter(Boolean).join(", ");

  return {
    url: SD_URL,
    key: SD35_KEY,
    payload: {
      prompt: opts.prompt,
      aspect_ratio: opts.aspectRatio,
      seed: opts.seed ?? 0,
      negative_prompt: combinedNegative,
      cfg_scale: 8.0, // Increased guidance for better adherence
      steps: 40     // Higher steps for better quality
    },
  };
}

function aspectRatioToDims(ar: string): { width: number; height: number } {
  switch (ar) {
    case '1:1':
      return { width: 1024, height: 1024 };
    case '9:16':
      return { width: 768, height: 1344 };
    case '16:9':
    default:
      return { width: 1344, height: 768 };
  }
}
