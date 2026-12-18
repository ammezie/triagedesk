import type { ModelMessage } from 'ai';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildTicketContext,
  compactHistory,
  estimateTokens,
} from '../src/services/contextService.js';
import { recordMessage } from '../src/services/ticketService.js';
import { resetDatabase } from './helpers/db.js';
import { decision } from './helpers/fixtures.js';
import { finalText, useModel } from './helpers/model.js';
import { post, useServer } from './helpers/server.js';

const summary = {
  customer_goal: 'Get the refund for ord_1001',
  facts: ['ord_1001 refunded on 2026-11-23'],
  commitments: ['Billing will trace the refund'],
  open_questions: ['Where the money is'],
};

function thread(count: number, size = 400): ModelMessage[] {
  return Array.from({ length: count }, (_, i) => ({
    role: i % 2 === 0 ? ('user' as const) : ('assistant' as const),
    content: `message ${i} ${'x'.repeat(size)}`,
  }));
}

describe('M4 compactHistory', () => {
  it('estimates tokens cheaply, growing with the text', () => {
    expect(estimateTokens(thread(2, 100))).toBeLessThan(estimateTokens(thread(2, 1000)));
    expect(estimateTokens(thread(4, 400))).toBeGreaterThan(estimateTokens(thread(2, 400)));
  });

  it('leaves a history under budget untouched, without a model call', async () => {
    const model = useModel({ doGenerate: finalText(summary) });
    const messages = thread(4);
    const result = await compactHistory(messages, { budget: 10_000 });
    expect(result.messages).toEqual(messages);
    expect(model.doGenerateCalls).toHaveLength(0);
  });

  it('summarises older turns and keeps the latest ones word for word', async () => {
    useModel({ doGenerate: finalText(summary) });
    const messages = thread(20);
    const result = await compactHistory(messages, { budget: 1_000, keepRecent: 6 });

    expect(result.messages).toHaveLength(7);
    expect(result.messages.slice(1)).toEqual(messages.slice(14));
    expect(JSON.stringify(result.messages[0])).toContain('ord_1001 refunded on 2026-11-23');
    expect(estimateTokens(result.messages)).toBeLessThan(estimateTokens(messages));
  });
});

describe('M4 buildTicketContext', () => {
  const server = useServer();
  beforeEach(resetDatabase);

  async function longTicket(turns: number) {
    useModel({ doGenerate: [finalText(decision())] });
    const res = await post(`${server.url}/tickets`, {
      customer_email: 'jane@example.com',
      subject: 'Refund',
      body: 'Where is my refund?',
    });
    if (res.status !== 201)
      throw new Error(`These tests need POST /tickets from Milestone 3 (got ${res.status})`);
    const created = await res.json();
    const id = created.ticket.id as string;
    for (let i = 0; i < turns; i++) {
      await recordMessage(
        id,
        i % 2 === 0 ? 'assistant' : 'customer',
        `turn ${i} ${'y'.repeat(1200)}`,
        new Date(Date.UTC(2026, 11, 1, 0, i + 1)),
      );
    }
    return id;
  }

  it('sends a short thread as it is', async () => {
    const id = await longTicket(2);
    const model = useModel({ doGenerate: finalText(summary) });
    const messages = await buildTicketContext(id);
    expect(messages).toHaveLength(3);
    expect(model.doGenerateCalls).toHaveLength(0);
  });

  it('compacts a long thread, and reuses the stored summary instead of summarising again', async () => {
    const id = await longTicket(40);

    const first = useModel({ doGenerate: finalText(summary) });
    const compacted = await buildTicketContext(id);
    expect(first.doGenerateCalls.length).toBeGreaterThan(0);
    expect(compacted.length).toBeLessThan(41);
    expect(JSON.stringify(compacted)).toContain(`turn 39 `);

    const second = useModel({ doGenerate: finalText(summary) });
    await buildTicketContext(id);
    expect(second.doGenerateCalls).toHaveLength(0);
  });
});
