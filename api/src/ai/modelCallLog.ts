import type { FinishReason, LanguageModelUsage } from 'ai';

export interface ModelCallRecord {
  operation: string;
  model: string;
  startedAt: number;
  finishReason: FinishReason | undefined;
  usage: LanguageModelUsage;
  steps?: number;
  ticketId?: string;
}

/**
 * M1. Logs one structured line per completed model call: operation, model,
 * ticket id, finish reason, steps, input, output and reasoning tokens, and
 * duration. Never log what the customer wrote.
 */
export function logModelCall(record: ModelCallRecord): void {
  void record;
  throw new Error('Not implemented (M1): logModelCall');
}
