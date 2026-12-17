import type { ToolInvocation, TriageResult } from '@triagedesk/contract';
import type { EvalCase } from './cases.js';

export type CheckName = 'category' | 'priority' | 'sentiment' | 'needs_human' | 'tools';

export interface Check {
  name: CheckName;
  passed: boolean;
  expected: string;
  actual: string;
}

export interface GradedOutput {
  decision: TriageResult;
  tools: ToolInvocation[];
}

/**
 * M5. One check per expectation the case sets, and only those:
 * - category, priority, sentiment: the decision's value is one of the allowed values;
 * - needs_human: equals the expected value;
 * - tools: every listed tool was called at least once (other calls are fine).
 */
export function gradeCase(evalCase: EvalCase, output: GradedOutput): Check[] {
  void evalCase;
  void output;
  throw new Error('Not implemented (M5): gradeCase');
}
