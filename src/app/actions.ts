"use server";

import { generateImagePromptsFromText } from "@/ai/flows/generate-image-prompts-from-text";
import { generateImagePromptsFromScreenshot } from "@/ai/flows/generate-image-prompts-from-screenshot";

import { logFeedback, FeedbackEntry } from '@/ai/utils/feedback-store';

type ActionResponse<T> = { success: true; data: T } | { success: false; error: string };

const MAX_RETRIES = 5;
const INITIAL_RETRY_DELAY_MS = 2000;

async function withRetry<T>(fn: () => Promise<T>, retries = MAX_RETRIES, attempt = 1): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (retries > 0) {
      let delay = INITIAL_RETRY_DELAY_MS * Math.pow(1.5, attempt - 1); // Exponential backoff
      
      // Check for specific "retry in Xs" message from Gemini
      const errorMessage = error instanceof Error ? error.message : String(error);
      const retryMatch = errorMessage.match(/retry in ([0-9.]+)s/);
      if (retryMatch && retryMatch[1]) {
        const recommendedWait = parseFloat(retryMatch[1]) * 1000;
        // Cap the wait time to 15 seconds to avoid hanging too long
        delay = Math.min(recommendedWait + 1000, 15000); 
      }

      console.warn(`Action failed, retrying in ${Math.round(delay)}ms... (${retries} attempts left). Error: ${errorMessage.slice(0, 100)}`);
      
      await new Promise(resolve => setTimeout(resolve, delay));
      return withRetry(fn, retries - 1, attempt + 1);
    }
    throw error;
  }
}

export async function getPromptsFromText(
  blogText: string,
  style?: string,
  intent?: string,
  lengthMode?: string,
  model?: string,
  imageType?: string,
  colorThemeMode?: string,
  presetColorThemeId?: string,
  customColorDescription?: string,
  customColorTheme?: any
): Promise<ActionResponse<Awaited<ReturnType<typeof generateImagePromptsFromText>>>> {
  try {
    const result = await withRetry(() => generateImagePromptsFromText({ 
      blogText,
      style: style as any,
      intent: intent as any,
      lengthMode: lengthMode as any,
      model,
      imageType: imageType as any,
      colorThemeMode: colorThemeMode as any,
      presetColorThemeId: presetColorThemeId as any,
      customColorDescription,
      customColorTheme
    }));
    return { success: true, data: result };
  } catch (e) {
    console.error(e);
    const errorMessage = e instanceof Error ? e.message : "An unknown error occurred.";
    const truncatedError = errorMessage.length > 150 ? errorMessage.slice(0, 150) + "..." : errorMessage;
    return { success: false, error: `Failed to generate prompts: ${truncatedError}` };
  }
}

export async function getAnalysisFromImage(
  photoDataUri: string, 
  model?: string, 
  imageType?: string, 
  redesignMode?: string,
  additionalImages?: string[],
  includeAccessibilityHints?: boolean,
  ocrText?: string,
  userText?: string,
  mode?: 'improve_only' | 'update_with_new_content',
  colorThemeMode?: string,
  presetColorThemeId?: string,
  customColorDescription?: string,
  customColorTheme?: any
): Promise<ActionResponse<Awaited<ReturnType<typeof generateImagePromptsFromScreenshot>>>> {
  try {
    const result = await withRetry(() => generateImagePromptsFromScreenshot({ 
      photoDataUri, 
      model, 
      imageType: imageType as any, 
      redesignMode: redesignMode as any,
      additionalImages,
      includeAccessibilityHints,
      ocrText,
      userText,
      mode: mode || 'improve_only',
      colorThemeMode: colorThemeMode as any,
      presetColorThemeId: presetColorThemeId as any,
      customColorDescription,
      customColorTheme
    }));
    return { success: true, data: result };
  } catch (e) {
    console.error(e);
    const errorMessage = e instanceof Error ? e.message : "An unknown error occurred.";
    const truncatedError = errorMessage.length > 150 ? errorMessage.slice(0, 150) + "..." : errorMessage;
    return { success: false, error: `Failed to analyze image: ${truncatedError}` };
  }
}

export async function submitFeedback(entry: Omit<FeedbackEntry, 'timestamp'>): Promise<ActionResponse<void>> {
  try {
    await logFeedback({
      ...entry,
      timestamp: new Date().toISOString()
    });
    return { success: true, data: undefined };
  } catch (e) {
    console.error("Feedback submission failed:", e);
    return { success: false, error: "Failed to submit feedback." };
  }
}
