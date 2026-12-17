import type { LanguageModel } from 'ai';

// DECIDE (M1): your provider. Install its AI SDK package (for example
// @ai-sdk/openai or @ai-sdk/google), read its key from the environment, and
// return the model for the given id. This is the only file that should know
// which provider you use. Tests replace it with a scripted model.
export function getModel(modelId: string): LanguageModel {
  void modelId;
  throw new Error('Not implemented (M1): getModel');
}
