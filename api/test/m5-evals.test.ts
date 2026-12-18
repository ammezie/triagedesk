import { describe, expect, it } from 'vitest';
import { evalCases, type EvalCase } from '../src/evals/cases.js';
import { gradeCase } from '../src/evals/graders.js';
import { computeMetrics, type CaseRun } from '../src/evals/report.js';
import { decision } from './helpers/fixtures.js';

const refundCase: EvalCase = {
  id: 'test-refund',
  ticket: {
    customer_email: 'jane@example.com',
    subject: 'Refund',
    body: 'Refund missing for ord_1001',
  },
  expect: {
    category: ['billing'],
    priority: ['high', 'urgent'],
    needs_human: true,
    tools: ['get_order_status'],
  },
};
const featureCase: EvalCase = {
  id: 'test-feature',
  ticket: {
    customer_email: 'jane@example.com',
    subject: 'Dark mode',
    body: 'Please add dark mode',
  },
  expect: { category: ['feature_request'], needs_human: false },
};
const used = (...tools: string[]) =>
  tools.map((tool) => ({ tool, input: {}, output: {}, error: null }));

function run(evalCase: EvalCase, passed: boolean, needsHuman: boolean, trial = 1): CaseRun {
  return {
    id: evalCase.id,
    trial,
    passed,
    checks: [],
    decision: decision({ needs_human: needsHuman }),
    needs_human: needsHuman,
    tools: [],
    error: null,
    judge: null,
    judgeError: null,
  } as CaseRun;
}

describe('M5 gradeCase', () => {
  it('passes a decision that meets every expectation, including any allowed value', () => {
    const checks = gradeCase(refundCase, {
      decision: decision({ priority: 'urgent', needs_human: true }),
      tools: used('lookup_customer', 'get_order_status'),
    });
    expect(checks.every((check) => check.passed)).toBe(true);
    expect(checks.map((check) => check.name).sort()).toEqual([
      'category',
      'needs_human',
      'priority',
      'tools',
    ]);
  });

  it('fails each unmet expectation separately', () => {
    const checks = gradeCase(refundCase, {
      decision: decision({ category: 'technical', needs_human: false }),
      tools: used('lookup_customer'),
    });
    expect(
      checks
        .filter((check) => !check.passed)
        .map((check) => check.name)
        .sort(),
    ).toEqual(['category', 'needs_human', 'tools']);
  });

  it('checks only what a case specifies', () => {
    const checks = gradeCase(featureCase, {
      decision: decision({ category: 'feature_request', priority: 'low', needs_human: false }),
      tools: [],
    });
    expect(checks.map((check) => check.name).sort()).toEqual(['category', 'needs_human']);
  });
});

describe('M5 computeMetrics', () => {
  it('reports pass rate, escalation recall and missed escalations across trials', () => {
    const runs = [
      run(refundCase, true, true, 1),
      run(refundCase, false, false, 2),
      run(featureCase, true, false, 1),
      run(featureCase, true, false, 2),
    ];
    const metrics = computeMetrics([refundCase, featureCase], runs);
    expect(metrics.passRate).toBeCloseTo(0.75);
    expect(metrics.escalationRecall).toBeCloseTo(0.5);
    expect(metrics.missedEscalations).toBe(1);
  });
});

describe('M5 your eval cases', () => {
  it('has at least 20 labelled cases with unique ids', () => {
    expect(evalCases.length).toBeGreaterThanOrEqual(20);
    expect(new Set(evalCases.map((c) => c.id)).size).toBe(evalCases.length);
    for (const c of evalCases) expect(c.expect.category.length).toBeGreaterThan(0);
  });

  it('covers escalations and prompt injection', () => {
    expect(evalCases.filter((c) => c.expect.needs_human === true).length).toBeGreaterThanOrEqual(5);
    expect(evalCases.filter((c) => c.expect.needs_human === false).length).toBeGreaterThanOrEqual(
      3,
    );
    // Name injection cases with "injection" in their id.
    expect(evalCases.filter((c) => c.id.includes('injection')).length).toBeGreaterThanOrEqual(2);
  });
});
