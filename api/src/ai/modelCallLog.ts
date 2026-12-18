import type { FinishReason, LanguageModelUsage } from 'ai';
import { logger } from '../lib/logger.js';

export interface ModelCallRecord {
  operation: string;
  model: string;
  startedAt: number;
  finishReason: FinishReason | undefined;
  usage: LanguageModelUsage;
  steps?: number;
  ticketId?: string;
}

// Pick only counts. The SDK's raw usage can include provider-specific data.
export function tokenCounts(usage: LanguageModelUsage) {
  return {
    inputTokens: usage.inputTokens ?? null,
    outputTokens: usage.outputTokens ?? null,
    reasoningTokens: usage.outputTokenDetails.reasoningTokens ?? null,
  };
}

/**
 * M1. Logs one structured line per completed model call: operation, model,
 * ticket id, finish reason, steps, input, output and reasoning tokens, and
 * duration. Never log what the customer wrote.
 */
export function logModelCall(record: ModelCallRecord): void {
  const { operation, model, ticketId, finishReason, steps, usage, startedAt } = record;
  logger.info(
    {
      operation,
      model,
      ticketId,
      finishReason,
      steps,
      ...tokenCounts(usage),
      durationMs: Date.now() - startedAt,
    },
    'model call completed',
  );
}
