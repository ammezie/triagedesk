import type { TriageResult } from '@triagedesk/contract';
import type { EvalCase } from './cases.js';
import type { Check } from './graders.js';

/** One trial of one case. */
export interface CaseRun {
  id: string;
  trial: number;
  passed: boolean;
  checks: Check[];
  decision: TriageResult | null;
  needs_human: boolean | null;
  tools: string[];
  /** Set when the run failed before a decision came back. */
  error: string | null;
  /** For the optional model judge. */
  judge?: unknown;
  judgeError?: string | null;
}

export interface EvalMetrics {
  /** Passing runs / all runs. */
  passRate: number;
  /** Of runs whose case requires escalation, the share where needs_human was true. Null when no case requires it. */
  escalationRecall: number | null;
  /** Runs whose case requires escalation but needs_human wasn't true. */
  missedEscalations: number;
  // Add what else you want to report: flaky cases, false escalations, errors, cost.
}

/** M5. Metrics across every run of every case. */
export function computeMetrics(cases: readonly EvalCase[], runs: readonly CaseRun[]): EvalMetrics {
  void cases;
  void runs;
  throw new Error('Not implemented (M5): computeMetrics');
}
