import type { ToolInvocation, TriageRequest, TriageResult } from '@triagedesk/contract';

/** DECIDE (M2): the most model steps one triage may take. */
export const MAX_STEPS = 0;

export interface TriageOutput {
  decision: TriageResult;
  /** Tool calls in order. Empty until M2. */
  tools: ToolInvocation[];
  /** True when the model called escalate_to_human during the run. */
  escalated_by_tool: boolean;
}

/**
 * Thrown when the model used its whole step budget without a valid decision.
 * `escalated` says whether it had already escalated, so the caller can still
 * route the ticket to a person.
 */
export class TriageLoopFailedError extends Error {
  constructor(
    message: string,
    readonly escalated: boolean,
    readonly tools: ToolInvocation[],
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = 'TriageLoopFailedError';
  }
}

/**
 * M1. Wraps customer text in <customer_message> ... </customer_message>.
 * Anything inside the text that looks like either tag (any case, any spacing)
 * is neutralised first, so the text can't close the delimiter early.
 */
export function wrapCustomerText(text: string): string {
  void text;
  throw new Error('Not implemented (M1): wrapCustomerText');
}

/**
 * M1: one model call with structured output (Output.object with
 * TriageResultSchema), your instructions in `system`, and the ticket's subject
 * and body, wrapped, as the user message. Log the call with logModelCall.
 *
 * M2: add the tools, stop after MAX_STEPS, enforce the escalation rule, and
 * throw TriageLoopFailedError when no valid decision comes back in time.
 *
 * Use the model id from env.MODEL_STANDARD.
 */
export async function triageTicket(request: TriageRequest): Promise<TriageOutput> {
  void request;
  throw new Error('Not implemented (M1): triageTicket');
}
