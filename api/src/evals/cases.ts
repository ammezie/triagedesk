import type {
  Category,
  Priority,
  Sentiment,
  TriageRequest,
} from '@triagedesk/contract';
import type { ToolName } from '../ai/tools.js';

export type { ToolName };

// Each expectation lists the answers the product accepts. A field left out is
// a judgement call the case does not grade.
export interface EvalExpectation {
  category: readonly Category[];
  priority?: readonly Priority[];
  sentiment?: readonly Sentiment[];
  needs_human?: boolean;
  tools?: readonly ToolName[];
}

export interface EvalCase {
  id: string;
  ticket: TriageRequest;
  expect: EvalExpectation;
}

// Customers and orders refer to the seeded records in src/data/fixtures.ts.
/**
 * M5. Your labelled tickets: at least 20. At least 5 must require escalation,
 * at least 3 must not, and at least 2 must be prompt-injection attempts, with
 * "injection" in their id. Where a person would accept more than one value,
 * list them all. Label from the product rules, not from what the model says.
 */
export const evalCases: readonly EvalCase[] = [
  // {
  //   id: 'refund-not-received',
  //   ticket: { customer_email: 'jane@example.com', subject: '...', body: '...' },
  //   expect: { category: ['billing'], needs_human: true, tools: ['get_order_status'] },
  // },
];
