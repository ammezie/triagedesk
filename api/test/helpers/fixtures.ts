import type { TriageResult } from '@triagedesk/contract';

export const decision = (overrides: Partial<TriageResult> = {}): TriageResult => ({
  category: 'billing',
  priority: 'high',
  sentiment: 'negative',
  language: 'en',
  summary: 'Refund for ord_1001 has not arrived.',
  suggested_action: 'Trace the refund with the payment processor.',
  needs_human: false,
  ...overrides,
});
