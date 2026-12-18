import { openai } from '@ai-sdk/openai';
import type { LanguageModel } from 'ai';

// The adapter reads OPENAI_API_KEY when making a request.
export function getModel(modelId: string): LanguageModel {
  return openai(modelId);
}
