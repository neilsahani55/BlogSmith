'use server';

/**
 * @fileOverview A flow that extracts text from a screenshot and provides a concise summary of the content.
 *
 * - summarizeScreenshotContent - A function that handles the screenshot summarization process.
 * - SummarizeScreenshotContentInput - The input type for the summarizeScreenshotContent function.
 * - SummarizeScreenshotContentOutput - The return type for the summarizeScreenshotContent function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeScreenshotContentInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      'A screenshot of text, as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.'    ),
});
export type SummarizeScreenshotContentInput = z.infer<typeof SummarizeScreenshotContentInputSchema>;

const SummarizeScreenshotContentOutputSchema = z.object({
  summary: z.string().describe('A concise summary of the content in the screenshot.'),
});
export type SummarizeScreenshotContentOutput = z.infer<typeof SummarizeScreenshotContentOutputSchema>;

export async function summarizeScreenshotContent(
  input: SummarizeScreenshotContentInput
): Promise<SummarizeScreenshotContentOutput> {
  return summarizeScreenshotContentFlow(input);
}

const ocrTool = ai.defineTool({
  name: 'extractTextFromImage',
  description: 'Extracts text from an image using OCR.',
  inputSchema: z.object({
    photoDataUri: z
      .string()
      .describe(
        'A screenshot, as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.'
      ),
  }),
  outputSchema: z.string(),
},
async (input) => {
    // TODO: Implement OCR text extraction from the data URI.
    // For now, return a placeholder.
    // Replace this with actual OCR implementation (e.g., using Tesseract or Google Cloud Vision).
    return "Extracted text from screenshot will appear here.  This is a placeholder.";
  }
);

const prompt = ai.definePrompt({
  name: 'summarizeScreenshotContentPrompt',
  input: {schema: SummarizeScreenshotContentInputSchema},
  output: {schema: SummarizeScreenshotContentOutputSchema},
  tools: [ocrTool],
  prompt: `You are an AI assistant that summarizes text extracted from screenshots.

  First, use the extractTextFromImage tool to extract the text from the image provided in the screenshot.
  Then, provide a concise summary of the extracted text.

  Screenshot: {{media url=photoDataUri}}
`,
});

const summarizeScreenshotContentFlow = ai.defineFlow(
  {
    name: 'summarizeScreenshotContentFlow',
    inputSchema: SummarizeScreenshotContentInputSchema,
    outputSchema: SummarizeScreenshotContentOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
