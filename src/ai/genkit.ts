import {genkit, z, GenerationCommonConfigSchema} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';
import {openAI} from 'genkitx-openai';

const OpenAiConfigSchema = GenerationCommonConfigSchema.extend({
  frequencyPenalty: z.number().min(-2).max(2).optional(),
  logitBias: z.record(z.string(), z.number().min(-100).max(100)).optional(),
  logProbs: z.boolean().optional(),
  presencePenalty: z.number().min(-2).max(2).optional(),
  seed: z.number().int().optional(),
  topLogProbs: z.number().int().min(0).max(20).optional(),
  user: z.string().optional(),
  visualDetailLevel: z.enum(["auto", "low", "high"]).optional(),
  extra_body: z.any().optional()
});

const plugins = [googleAI()];

if (process.env.NVIDIA_API_KEY) {
  plugins.push(
    openAI({
      apiKey: process.env.NVIDIA_API_KEY,
      baseURL: 'https://integrate.api.nvidia.com/v1',
      models: [
        {
          name: 'deepseek-ai/deepseek-v3.2',
          info: {
            label: 'DeepSeek V3.2',
            supports: { multiturn: true, media: false, tools: true },
            versions: ['deepseek-v3.2']
          },
          configSchema: OpenAiConfigSchema
        },
        {
          name: 'qwen/qwen3-235b-a22b',
          info: {
            label: 'Qwen 3 (235B)',
            supports: { multiturn: true, media: false, tools: true },
            versions: ['qwen3-235b-a22b']
          },
          configSchema: OpenAiConfigSchema
        },
        {
          name: 'z-ai/glm4.7',
          info: {
            label: 'GLM 4.7',
            supports: { multiturn: true, media: false, tools: true },
            versions: ['glm4.7']
          },
          configSchema: OpenAiConfigSchema
        },
        {
          name: 'moonshotai/kimi-k2-instruct-0905',
          info: {
            label: 'Moonshot AI / Kimi k2 Instruct',
            supports: { multiturn: true, media: false, tools: true },
            versions: ['kimi-k2-instruct-0905']
          },
          configSchema: OpenAiConfigSchema
        }
      ]
    })
  );
}

export const ai = genkit({
  plugins,
  model: 'googleai/gemini-2.5-flash',
});
