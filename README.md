# Blogsmith AI - Intelligent Content & Image Analysis System

## Explaining the Project

**Blogsmith AI** is a state-of-the-art content repurposing engine designed for marketers, designers, and content creators. It bridges the gap between written content and visual storytelling by using advanced Generative AI to craft industry-standard image prompts and even trigger image generation for supported models.

Whether you have a blog post that needs a hero image or a rough screenshot that needs a professional makeover, Blogsmith AI analyzes the semantic and visual context to generate copy-paste ready prompts for **Midjourney v6**, **DALL-E 3**, **Stable Diffusion XL**, and **Flux**. For some platforms (Flux and Stable Diffusion 3.5), it can call an API endpoint directly to render images from within the app.

---

## Features

### 1. Intelligent Text-to-Image Analysis
*   **Semantic Understanding**: Goes beyond keyword extraction. The AI understands the *topic, tone, and context* of your text (e.g., distinguishing between a "corporate" vs. "playful" vibe).
*   **Session Prompting**: Uses a multi-step internal reasoning process (Basic Draft -> Gap Analysis -> Refinement -> Final Polish) to ensure high-quality output.
*   **Unified Analysis Pipeline**: Merges text and visual context into a coherent `UnifiedAnalysis` object, ensuring consistent understanding across all modalities.
*   **Result**: Returns a tailored prompt optimized for your specific content, not just a generic description.

### 2. Advanced Screenshot Enhancement ("Rx for Bad UI")
*   **Visual Structure Analysis**: Analyzes uploaded screenshots to understand their layout (e.g., "Dashboard layout with sidebar and main chart area").
*   **"Perfect" vs. "Needs Edit" Verdict**: Automatically judges if an image is production-ready.
*   **Structure Preservation**: If edits are needed, the AI generates prompts that **strictly preserve the base layout** while upgrading the visual style (e.g., "Keep the chart positioning, but change the style to Glassmorphism with a dark neon palette").

### 3. Multi-Model Support (DeepSeek & NVIDIA NIM)
The system integrates high-performance third-party models via **NVIDIA NIM API**:
*   **DeepSeek R1 (DeepSeek-V3.2)**: Advanced reasoning model (via OpenAI-compatible NVIDIA NIM) used for high-quality prompt generation and analysis.
*   **Qwen 3 (235B)**: Large-scale model for detailed and creative outputs.
*   **GLM 4.7**: Optimized for general-purpose tasks.
*   **Google Gemini 2.5 Flash**: Fast and efficient model for rapid analysis (default “fast” mode).

You can choose a **Model Strategy** in the UI (e.g., “Fast” using Gemini 2.5 Flash, or “Quality” using DeepSeek R1 v3.2) and the frontend will automatically select the right backend model.

### 4. Robust Quality Scoring & Optimization
*   **Automated Quality Scoring**: Every generated prompt is scored on Completeness, Specificity, Coherence, and Length Optimization.
*   **De-Vagueness Pass**: Automatically removes generic filler words ("nice", "good", "beautiful") to ensure specific, actionable descriptions.
*   **Conflict Resolution**: Detects and resolves contradictory style terms (e.g., removing "photorealistic" if "flat vector" is present).
*   **Smart Defaults**: Ensures minimal viable descriptions for optional components to prevent "completeness" penalties.
*   **Debug Visibility**: Detailed `QUALITY_DEBUG` logs in the terminal show exactly how each prompt was scored.
*   **UX Integration**: The frontend displays an overall score, per-dimension breakdown, and actionable suggestions to quickly improve prompts.

### 5. Multi-Platform Master Prompts
The system generates specialized prompts for the leading AI image generators:

| Platform | Optimization Strategy | Example Output |
| :--- | :--- | :--- |
| **Midjourney** | Short, high-signal phrases with parameters. | `Cyberpunk workspace, neon blue lighting, cinematic exposure --ar 16:9 --q 2 --s 750` |
| **DALL-E 3** | Natural, descriptive paragraphs. | `A photo-realistic wide shot of a futuristic workspace featuring neon blue lighting...` |
| **Stable Diffusion** | Weighted tags and negative prompts. | `(cyberpunk workspace:1.3), neon lighting, 8k, best quality, NEGATIVE: blurry, distorted` |
| **Flux** | Functional, detailed descriptions. | `Futuristic workspace with neon blue lighting. High contrast. Sharp focus.` |

Each platform-specific prompt is derived from a single **Master Universal Prompt** that is displayed in the UI and used as the “source of truth” for feedback and iteration.

### 6. In-App Image Generation (Flux & Stable Diffusion)
For certain platforms, Blogsmith AI can generate images directly from the browser by calling a dedicated API route:

*   **Flux** and **Stable Diffusion 3.5**:
    *   The UI exposes a “Generate with Flux” or “Generate with SD 3.5” button next to relevant prompts.
    *   These buttons call `/api/generate-image`, passing the model, prompt, aspect ratio, and style preset.
    *   The generated image is displayed inline, with options to open in a new tab or download.

This makes it easy to go from content → prompt → image without leaving the app.

### 7. Ten-Part Prompt Framework
Every generated prompt is built using a professional 10-part framework to ensure consistency and quality:
1.  **Subject**: The core focus.
2.  **Action/Context**: What is happening.
3.  **Environment**: Setting and background.
4.  **Mood/Story**: Emotional resonance.
5.  **Visual Style**: Artistic medium (e.g., "3D Render", "Oil Painting").
6.  **Lighting/Color**: Specific lighting cues (e.g., "Volumetric lighting").
7.  **Camera**: Lens and angle details.
8.  **Texture/Detail**: Surface materials.
9.  **Quality**: Rendering keywords.
10. **Constraints**: Negative prompts.

---

## Tech Stack & Architecture

### Tech Stack
*   **Frontend**: Next.js 15 (App Router), React 19, TailwindCSS, Shadcn UI.
*   **AI Engine**: Google Genkit (TypeScript AI SDK).
*   **Model Provider**: 
    *   Google Gemini Pro & Gemini Pro Vision (via Vertex AI or AI Studio).
    *   NVIDIA NIM API (for DeepSeek, Qwen, GLM).
*   **State Management**: React Hooks & Server-Side Actions.
*   **Validation**: Zod (Schema validation).
*   **Build Tool**: Turbopack (Next.js Dev Server).

### AI Flow
1.  **Input**: User sends text or image.
2.  **Genkit Flow**:
    *   `src/ai/flows/generate-image-prompts-from-text.ts`: Processes text using `GenerateImagePromptsFromTextFlow`.
    *   `src/ai/flows/generate-image-prompts-from-screenshot.ts`: Processes images using `GenerateImagePromptsFromScreenshotFlow`.
3.  **Unified Analysis**: Inputs are normalized into a `UnifiedAnalysis` object.
4.  **Prompt Generation**:
    *   **Conflict Resolution**: `detectAndResolveConflicts` ensures style consistency.
    *   **Sanitization**: `sanitizeComponent` cleans up vague language.
    *   **Formatting**: `PromptGenerator` formats components for each platform.
    *   **Scoring**: `QualityScorer` evaluates the final output.
5.  **Output**: JSON response with structured data, quality scores, and debug info is sent to the frontend.

---

## Setup & Getting Started

### Prerequisites
*   Node.js v20.0.0 or higher.
*   A Google Cloud Project with Vertex AI API enabled OR a Google AI Studio API Key.
*   (Optional) NVIDIA NIM API Key for DeepSeek/Qwen support.

### Installation

1.  **Clone the Repository**:
    ```bash
    git clone https://github.com/yourusername/blogsmith-ai.git
    cd blogsmith-ai
    ```

2.  **Install Dependencies**:
    ```bash
    npm install
    ```

3.  **Environment Setup**:
    Create a `.env.local` file in the root directory:
    ```env
    # Option 1: Google AI Studio Key (Simpler)
    GOOGLE_GENAI_API_KEY=your_api_key_here

    # Option 2: Vertex AI (Enterprise)
    GCLOUD_PROJECT=your_project_id
    GCLOUD_LOCATION=us-central1
    
    # NVIDIA NIM API (For DeepSeek/Qwen)
    NVIDIA_API_KEY=your_nvidia_key_here
    ```

4.  **Run Development Server**:
    ```bash
    npm run dev
    ```
    The app will be available at `http://localhost:9080`.

---

## 📖 User Guide

### Scenario A: You wrote a blog post
1.  Open the **"From Text"** tab.
2.  Paste your entire blog post or the specific section you need an image for.
3.  Select your desired **Prompt Budget** (Compact, Balanced, Rich).
4.  Choose a **Model Strategy** (Fast vs Quality) and optional AI model (e.g., Gemini Flash vs DeepSeek R1).
5.  (Optional) Choose a specific **Brand Style** (e.g., modern SaaS, minimal editorial) or **Image Type**.
6.  Click **Generate Prompts**.
7.  The system will analyze the text and give you tabs for **Master**, **Midjourney**, **DALL-E**, **Stable Diffusion**, **Flux**, and an optional **Design Brief**.
8.  Review the **Quality Score** card (overall score, breakdown, and suggestions).
9.  Select your preferred tool, copy the prompt (or click “Generate with Flux/SD 3.5” where available), and use it in your generator.

### Scenario B: You have a rough UI mockup
1.  Open the **"From Screenshot"** tab.
2.  Upload your screenshot (e.g., a hand-drawn wireframe or a basic dashboard).
3.  (Optional) Expand **Advanced Configuration** to select:
    *   A specific **AI Model** (e.g., DeepSeek R1 via NVIDIA NIM, Gemini 2.5 Flash).
    *   An **Image Type** (dashboard, mobile app, landing page, logo, etc.).
    *   Screenshot modes (e.g., redesign vs analysis) and color/brand options.
4.  Click **Analyze & Generate Prompts**.
5.  The AI will analyze the layout, suggest improvements while preserving structure, and output platform-specific prompts plus a Master Universal Prompt.
6.  Copy the generated prompt to your image generation tool, or trigger generation directly for supported platforms.

---

## 🤝 Contributing

We welcome contributions! Please see `CONTRIBUTING.md` for details on how to submit pull requests, report issues, and suggest improvements.

## 📄 License

This project is licensed under the MIT License - see the `LICENSE` file for details.

---

## Configuration & Credentials

All credentials are provided via environment variables, typically using a local `.env.local` file for development. Do **not** commit real API keys or secrets to version control.

### Required / Optional Variables

| Name                   | Required | Used By                                | Purpose |
| ---------------------- | -------- | --------------------------------------- | ------- |
| `GOOGLE_GENAI_API_KEY` | Yes      | `src/ai/genkit.ts` (Google Genkit)     | API key for Google Gemini models used in all Genkit flows (text and screenshot). |
| `GEMINI_API_KEY`       | Optional | Google SDKs (indirect)                 | Alternative Gemini key; kept for compatibility with some tools. Not referenced directly in this repo. |
| `NVIDIA_API_KEY`       | Optional | `src/ai/genkit.ts` (OpenAI-compatible) | NVIDIA NIM key for text‑only LLMs (DeepSeek, Qwen, GLM, Moonshot) via OpenAI‑compatible API. |
| `NVIDIA_NIM_BASE_URL`  | Optional | NVIDIA client configuration             | Base URL for NVIDIA NIM; current code uses a hard‑coded URL, this is reserved for future configuration. |
| `NVIDIA_API_KEY_FLUX`  | Optional | `src/app/api/generate-image/route.ts`  | NVIDIA NIM key for Flux image generation; required to use the “Generate with Flux” button. |
| `NVIDIA_API_KEY_SD35`  | Optional | `src/app/api/generate-image/route.ts`  | NVIDIA NIM key for Stable Diffusion 3 / 3.5 image generation; required to use the “Generate with SD 3.5” button. |

Notes:
- Prompt generation (text/screenshot flows) only needs the Google Gemini key.
- In‑app image rendering from the UI requires the relevant NVIDIA image keys.
- The app does not connect to any databases and does not implement user authentication; there are no database or auth credentials.

Example `.env.local` (values are placeholders):

```env
GOOGLE_GENAI_API_KEY=your_google_gemini_key

# Optional: alternative Gemini key
GEMINI_API_KEY=your_gemini_key

# Optional: NVIDIA text LLMs
NVIDIA_API_KEY=your_nvidia_text_key
NVIDIA_NIM_BASE_URL=https://integrate.api.nvidia.com/v1

# Optional: NVIDIA image models
NVIDIA_API_KEY_FLUX=your_nvidia_flux_key
NVIDIA_API_KEY_SD35=your_nvidia_sd35_key
```

---

## Project Layout

Below is a high‑level map of the project with the purpose of each major part and how they work together.

### Root

- `package.json` – Defines dependencies and npm scripts (`dev`, `build`, `start`, `lint`, `typecheck`).
- `package-lock.json` – Lockfile for reproducible installs.
- `tsconfig.json` – TypeScript configuration (strict mode, bundler resolution, `@/*` path alias).
- `next.config.ts` – Next.js configuration (image domains, server actions, relaxed build checks).
- `tailwind.config.ts` – TailwindCSS setup (content paths, theme tokens, custom animations).
- `postcss.config.mjs` – PostCSS configuration used by Tailwind and Next.
- `.eslintrc.json` – ESLint rules extending `next/core-web-vitals`.
- `.gitignore` – Excludes `node_modules`, `.next`, build outputs, `.env*`, and Firebase logs.
- `next-env.d.ts` – Auto‑generated Next TypeScript declarations.
- `.env.local` – Local development environment variables (not for commit).
- `components.json` – Shadcn UI configuration (aliases for `@/components`, `@/lib`, `@/hooks`, etc.).
- `apphosting.yaml` – Firebase App Hosting configuration (runtime scaling).
- `README.md` – Documentation for the project (this file).

### `src/app` – Next.js App Router

- `layout.tsx` – Root layout:
  - Imports `globals.css`.
  - Wraps the app with `AppStateProvider` and renders the global `Toaster`.
  - Provides metadata using values from `src/assets/branding.ts`.
- `page.tsx` – Main application page:
  - Renders the header, tabs (Text / Screenshot / History), and main form.
  - Calls server actions (`getPromptsFromText`, `getAnalysisFromImage`) and passes results to `ResultsDisplay`.
  - Integrates helper components (wizard selector, visual type selector, color selectors, file upload, history panel).
- `globals.css` – Tailwind base styles and theme variables.
- `actions.ts` – Server actions:
  - Wrap Genkit flows for text and screenshot prompt generation.
  - Handle and normalize errors to simplify client‑side logic.
  - Forward feedback submissions to the feedback store.
- `api/generate-image/route.ts` – API route for NVIDIA image generation:
  - Validates incoming JSON body.
  - Builds payloads for Flux and SD3.5.
  - Normalizes NVIDIA responses into a consistent `{ image: { url, base64 } }` shape for the UI.

### `src/components` – Feature & UI Components

- `components/ui/*` – Shadcn UI primitives (buttons, dialogs, form controls, tabs, toasts, etc.).
- `header.tsx` – Sticky top bar with app name and icon.
- `file-upload.tsx` – Handles screenshot upload, drag‑and‑drop, and preview.
- `results-display.tsx` – Central results component:
  - Shows master and per‑platform prompts.
  - Displays quality scoring and suggestions.
  - Exposes quick‑fix chips and feedback controls.
  - Triggers `/api/generate-image` calls and renders returned images.
- `history-panel.tsx` – Displays previous runs and allows re‑loading them.
- `quick-fix-chips.tsx` – Small chips to quickly request “less busy”, “more minimal”, “more colorful”, etc., causing a new generation with adjusted parameters.
- `color-theme-selector.tsx`, `advanced-color-builder.tsx` – Color and theme controls.
- `visual-image-type-selector.tsx`, `wizard-selector.tsx`, `input-helpers.tsx`, `sample-gallery.tsx` – Additional UX helpers for common use cases.

### `src/ai` – AI Flows & Utilities

- `genkit.ts` – Central Genkit configuration:
  - Registers Google AI plugin using `GOOGLE_GENAI_API_KEY`.
  - Optionally registers NVIDIA NIM text models when `NVIDIA_API_KEY` is set.
  - Exports `ai`, which all flows use.
- `flows/generate-image-prompts-from-text.ts` – Text input flow:
  - Accepts content and options.
  - Uses utilities under `src/ai/utils` to build a structured prompt and quality scores.
- `flows/generate-image-prompts-from-screenshot.ts` – Screenshot flow:
  - Accepts base64 images and configuration.
  - Produces analysis, prompts, and recommendations.
- `flows/generate-image.ts`, `flows/summarize-screenshot-content.ts` – Supporting flows for image generation and summarization.
- `utils/*` – Shared AI utilities:
  - Prompt component builders, platform formatters, conflict resolution, quality scoring, OCR cleaning, style profiles, image type blueprints, sanity preview helpers, theme engine, and feedback store.

### `src/hooks`, `src/context`, `src/lib`, `src/assets`

- `hooks/use-toast.ts` – Wraps Shadcn toast logic in a simple hook.
- `hooks/use-history.ts` – Manages client‑side history of past generations.
- `context/AppStateContext.tsx` – Simple global state (e.g., sidebar toggling).
- `lib/types.ts` – Shared TypeScript types (e.g., result payloads).
- `lib/utils.ts` – General utilities, including helpers for file → data URI conversion.
- `assets/branding.ts` – App name and tagline, used by the header and layout.

### `src/pages`, `src/App.tsx`, `src/index.tsx`

These files provide optional React SPA entry points:
- `pages/HomePage.tsx` – Wraps the main page component for non‑Next hosting if needed.
- `App.tsx` – Root React component for a plain React render.
- `index.tsx` – Bootstraps `App` into a DOM root using `createRoot`.

They are not required for the Next.js runtime but are useful if you ever extract the UI into a standalone React application.

---

## API Details

### Server Actions (AI Flows)

- `getPromptsFromText` (in `src/app/actions.ts`)
  - Input: blog text, image type, brand style, prompt budget, model strategy.
  - Behavior: calls the Genkit flow `generate-image-prompts-from-text.ts`, handles retries and errors.
  - Output: structured JSON containing:
    - Unified analysis.
    - Master prompt and platform-specific prompts.
    - Quality scores and suggestions.

- `getAnalysisFromImage`
  - Input: base64 screenshot(s), image type, brand/style configuration, model choice.
  - Behavior: calls the Genkit flow `generate-image-prompts-from-screenshot.ts`.
  - Output: analysis details, prompt set, quality metrics.

- `submitFeedback`
  - Input: hashed master prompt, rating, optional notes.
  - Behavior: forwards data to `feedback-store.ts` to append an entry to `prompt-feedback-log.json`.

These actions are invoked from the main page (`src/app/page.tsx`) using the Next.js server actions pattern.

### REST API Route: `/api/generate-image`

- File: `src/app/api/generate-image/route.ts`
- Method: `POST`
- Expected JSON body:

```json
{
  "model": "flux" | "sd35",
  "prompt": "string",
  "negativePrompt": "string (optional)",
  "aspectRatio": "16:9" | "1:1" | "9:16 (optional, defaults 16:9)",
  "seed": 1234,
  "stylePreset": "string (optional)"
}
```

- Behavior:
  - Validates that `model` and `prompt` are provided.
  - Selects NVIDIA endpoint:
    - `model = "flux"` → uses `NVIDIA_API_KEY_FLUX` and Flux dev URL.
    - `model = "sd35"` → uses `NVIDIA_API_KEY_SD35` and SD3 medium URL.
  - Builds a model-specific payload:
    - Flux: width/height based on aspect ratio, steps, seed.
    - SD3.5: prompt, aspect_ratio, negative_prompt, cfg_scale, steps.
  - Handles different response formats from NVIDIA (`artifacts`, `data`, `image`).

- Response (normalized):

```json
{
  "model": "flux",
  "prompt": "string",
  "params": {
    "aspectRatio": "16:9",
    "seed": 1234
  },
  "image": {
    "url": "https://example.com/image.png or null",
    "base64": "data:image/png;base64,... or null"
  }
}
```

Errors are returned with HTTP 4xx/5xx codes and an `error` field (plus optional `details`).

---

## Development Notes

- **Scripts**
  - `npm run dev` – Start Next.js dev server on `http://localhost:9080`.
  - `npm run build` – Production build.
  - `npm start` – Start the production server.
  - `npm run lint` – Run ESLint.
  - `npm run typecheck` – Run TypeScript in no‑emit mode.

- **Coding conventions**
  - Use TypeScript for all new logic (`.ts` / `.tsx`).
  - Keep shared types in `src/lib/types.ts`.
  - Use Shadcn UI components from `src/components/ui` instead of ad‑hoc HTML where possible.
  - Keep AI behavior inside Genkit flows (`src/ai/flows`) and utilities (`src/ai/utils`); do not call vendor APIs directly from React components.

- **Runtime artifacts**
  - `prompt-feedback-log.json` is a runtime log created by `feedback-store.ts`.
  - This file should not be committed to Git; it is considered a local artifact.

---

## Branding Guidelines

- Branding configuration lives in `src/assets/branding.ts`:
  - Contains values such as `APP_NAME` and `APP_TAGLINE`.
  - Used by `src/app/layout.tsx` (for `<title>` and `<meta>` description) and `src/components/header.tsx`.

- To rebrand:
  - Update `APP_NAME` and `APP_TAGLINE` in `branding.ts`.
  - Optionally adjust hero copy in the top of `README.md` and any marketing text in `page.tsx`.

- Icons and visual identity:
  - The header uses an icon from `lucide-react` (`PenSquare`) and Tailwind utility classes.
  - Colors are derived from Tailwind CSS variables defined in `globals.css` and `tailwind.config.ts`.

---

## Theme System

- Tailwind theme:
  - Configured in `tailwind.config.ts`, with CSS variables like `--background`, `--foreground`, `--primary`, etc.
  - Components use these tokens so changing them in one place updates the whole UI.

- Shadcn UI integration:
  - Uses the standard Shadcn theme structure with `bg-background`, `text-foreground`, `border-border`, etc.
  - Dark mode is supported via `darkMode: ["class"]`.

- Color and style controls in the app:
  - `color-theme-selector.tsx` and `advanced-color-builder.tsx` let the user control palette and theme presets for generated prompts.
  - `style-profiles.ts` (in `src/ai/utils`) holds AI-level visual style profiles (e.g., “modern SaaS dashboard”).

Together, these ensure that the visual identity of the UI and the style of generated images stay aligned.

---

## Cross-Platform Consistency

- Unified analysis:
  - Both text and screenshot flows produce a single `UnifiedAnalysis` object which is used as the source of truth for prompt generation.

- Master prompt:
  - A single master prompt is generated and then transformed into:
    - Midjourney optimized prompt.
    - DALL‑E 3 style paragraph.
    - Stable Diffusion tag/negative prompt structure.
    - Flux-friendly concise description.

- Quick-fix actions:
  - `quick-fix-chips.tsx` adjusts the intent (e.g., “less busy”, “more minimal”) in a consistent way across all platforms by feeding back into the same underlying configuration and flows.

This design keeps the mood, subject, and brand cues consistent whether you use Midjourney, DALL‑E, Stable Diffusion, or Flux.

---

## Production Checklist

Before deploying this project to production, verify the following:

- **Environment & Credentials**
  - `GOOGLE_GENAI_API_KEY` is set and valid.
  - `NVIDIA_API_KEY_FLUX` / `NVIDIA_API_KEY_SD35` are set if in‑app image generation should work.
  - All secrets are stored in the hosting provider’s secret manager or environment configuration, not in the repository.

- **Build & Runtime**
  - `npm run build` completes without unexpected warnings.
  - Dev server behaves as expected when started with `npm start` on production build.

- **Logging & Artifacts**
  - `prompt-feedback-log.json` (and any other local logs) are in `.gitignore` or otherwise not committed.
  - No `.env*` files are tracked in Git.

- **UI & UX**
  - Header branding (`branding.ts`) matches the desired product name and tagline.
  - All tabs (Text, Screenshot, History) operate correctly.
  - Image generation buttons work in the environments where NVIDIA keys are provided.

- **Security**
  - Public repository does not contain real API keys or sensitive URLs.
  - CORS and hosting configuration (e.g., Firebase App Hosting) match your deployment needs.

Once this checklist is satisfied, you can safely publish or update the GitHub repository and deploy to your chosen hosting platform.
