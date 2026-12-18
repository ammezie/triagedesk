import type { ModelMessage } from 'ai';

export interface CompactionResult {
  /** What to send to the model. */
  messages: ModelMessage[];
  compacted: boolean;
}

/**
 * M4. A cheap token estimate for a list of messages, used only to decide when
 * to compact. It must grow with the length of the text.
 */
export function estimateTokens(messages: readonly ModelMessage[]): number {
  void messages;
  throw new Error('Not implemented (M4): estimateTokens');
}

/**
 * M4. When `messages` is over `budget` (default env.CONTEXT_TOKEN_BUDGET),
 * returns one summary message followed by the last `keepRecent` messages,
 * unchanged. Under budget, returns the messages unchanged, with no model call.
 *
 * The summary is structured (the customer's goal, facts such as order ids and
 * dates, commitments, open questions) and is made with env.MODEL_SMALL when
 * set, else env.MODEL_STANDARD. Long histories are summarised in chunks.
 * `prior` lets a caller pass a summary it already has, covering the first
 * `coveredCount` messages, so only newer ones are summarised.
 */
export async function compactHistory(
  messages: ModelMessage[],
  options: {
    budget?: number;
    keepRecent?: number;
    prior?: { summary: unknown; coveredCount: number };
  } = {},
): Promise<CompactionResult> {
  void messages;
  void options;
  throw new Error('Not implemented (M4): compactHistory');
}

/**
 * M4. What the model sees for a stored ticket: its messages rebuilt as model
 * messages (customer text wrapped), then `extra`, compacted when over budget.
 * Stores the summary it makes and reuses it next time, so old turns are never
 * summarised twice, and never replaces a summary with one that covers less.
 * Throws a 404 HttpError for an unknown ticket.
 */
export async function buildTicketContext(
  ticketId: string,
  extra: ModelMessage[] = [],
): Promise<ModelMessage[]> {
  void ticketId;
  void extra;
  throw new Error('Not implemented (M4): buildTicketContext');
}
