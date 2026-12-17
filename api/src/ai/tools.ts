import type { ToolInvocation } from '@triagedesk/contract';
import type { Tool } from 'ai';

export const TOOL_NAMES = [
  'lookup_customer',
  'list_customer_orders',
  'get_order_status',
  'check_account_status',
  'check_refund_eligibility',
  'escalate_to_human',
] as const;
export type ToolName = (typeof TOOL_NAMES)[number];

export type TriageTools = Record<ToolName, Tool>;

export interface ToolRecorder {
  /** Every call, in the order it happened, including failed ones (error set, output null). */
  invocations: ToolInvocation[];
  /** True once escalate_to_human has been called. */
  escalated: boolean;
}

/**
 * M2. Creates the six tools for one triage run, scoped to the ticket's sender.
 *
 * - lookup_customer {}: { found: true, customer_id, name, plan, ... } or { found: false }.
 * - list_customer_orders {}: { found, orders: [...] }, the sender's orders, newest first.
 * - get_order_status { order_id }: { found: true, order_id, status, ... } or
 *   { found: false, order_id }. Another customer's order must look exactly like a missing one.
 * - check_account_status {}: { found: true, status, ... } or { found: false }.
 * - check_refund_eligibility { order_id }: the result of checkRefundEligibility,
 *   using `now()`, for the sender's own order only.
 * - escalate_to_human { reason }: { escalated: true }, and sets recorder.escalated.
 *
 * Use the read-only lookups in src/data/store.ts. Write each tool's description
 * for the model: when to call it, and what it returns.
 */
export function createTriageTools(
  customerEmail: string,
  now: () => Date = () => new Date(),
): { tools: TriageTools; recorder: ToolRecorder } {
  void customerEmail;
  void now;
  throw new Error('Not implemented (M2): createTriageTools');
}
