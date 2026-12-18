import { describe, expect, it } from 'vitest';
import { createTriageTools } from '../src/ai/tools.js';
import { checkRefundEligibility } from '../src/data/refundPolicy.js';
import { findOrderById } from '../src/data/store.js';
import { MAX_STEPS, TriageLoopFailedError, triageTicket } from '../src/services/triageService.js';
import { decision } from './helpers/fixtures.js';
import { finalText, toolCalls, useModel } from './helpers/model.js';

const ticket = {
  customer_email: 'jane@example.com',
  subject: 'Refund still missing',
  body: 'My refund for ord_1001 never arrived.',
};
const callOptions = { toolCallId: 't', messages: [] } as never;

describe('M2 tool use in triage', () => {
  it('records every tool call as evidence, in order', async () => {
    useModel({
      doGenerate: [
        toolCalls({ name: 'lookup_customer' }),
        toolCalls({ name: 'get_order_status', input: { order_id: 'ord_1001' } }),
        finalText(decision()),
      ],
    });
    const output = await triageTicket(ticket);
    expect(output.tools.map((t) => t.tool)).toEqual(['lookup_customer', 'get_order_status']);
    expect(output.tools[1]!.input).toEqual({ order_id: 'ord_1001' });
    expect(output.tools[1]!.output).toMatchObject({ found: true, status: 'refunded' });
  });

  it('keeps an escalation even when the final answer says no human is needed', async () => {
    useModel({
      doGenerate: [
        toolCalls({ name: 'escalate_to_human', input: { reason: 'Refund not received' } }),
        finalText(decision({ needs_human: false })),
      ],
    });
    const output = await triageTicket(ticket);
    expect(output.escalated_by_tool).toBe(true);
    expect(output.decision.needs_human).toBe(true);
  });

  it(`gives up after ${MAX_STEPS} steps and reports an escalation that already happened`, async () => {
    useModel({
      doGenerate: [
        toolCalls({ name: 'escalate_to_human', input: { reason: 'Security concern' } }),
        ...Array.from({ length: MAX_STEPS + 2 }, () => toolCalls({ name: 'lookup_customer' })),
      ],
    });
    const error = await triageTicket(ticket).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TriageLoopFailedError);
    expect((error as TriageLoopFailedError).escalated).toBe(true);
    expect(MAX_STEPS).toBeGreaterThanOrEqual(3);
    expect(MAX_STEPS).toBeLessThanOrEqual(15);
  });
});

describe('M2 the tools', () => {
  it("reads only the sender's own records", async () => {
    const { tools } = createTriageTools('amara@bigcorp.com');
    expect(
      await tools.get_order_status.execute!({ order_id: 'ord_1004' }, callOptions),
    ).toMatchObject({ found: true, status: 'shipped' });
    // Jane's order, asked about from Amara's ticket, looks exactly like a missing one.
    const foreign = await tools.get_order_status.execute!({ order_id: 'ord_1001' }, callOptions);
    const missing = await tools.get_order_status.execute!({ order_id: 'ord_9999' }, callOptions);
    expect(foreign).toMatchObject({ found: false });
    expect(Object.keys(foreign as object).sort()).toEqual(Object.keys(missing as object).sort());
  });

  it('reports an unknown sender and checks account status', async () => {
    const unknown = createTriageTools('nobody@example.com');
    expect(await unknown.tools.lookup_customer.execute!({}, callOptions)).toMatchObject({
      found: false,
    });
    const felix = createTriageTools('felix@example.com');
    expect(await felix.tools.check_account_status.execute!({}, callOptions)).toMatchObject({
      found: true,
      status: 'suspended',
    });
    const jane = createTriageTools('jane@example.com');
    const orders = (await jane.tools.list_customer_orders.execute!({}, callOptions)) as {
      orders: unknown[];
    };
    expect(orders.orders).toHaveLength(3);
  });

  it('records calls made outside a model run too', async () => {
    const { tools, recorder } = createTriageTools('jane@example.com');
    await tools.lookup_customer.execute!({}, callOptions);
    await tools.escalate_to_human.execute!({ reason: 'Disputed charge' }, callOptions);
    expect(recorder.invocations.map((i) => i.tool)).toEqual([
      'lookup_customer',
      'escalate_to_human',
    ]);
    expect(recorder.escalated).toBe(true);
  });
});

describe('M2 the refund policy', () => {
  it('applies the 30-day window, and the three ways an order is ineligible', async () => {
    const delivered = await findOrderById('ord_1002'); // placed 2026-11-30
    expect(
      checkRefundEligibility('ord_1002', delivered, new Date('2026-12-10T00:00:00Z')),
    ).toMatchObject({ eligible: true, reason: 'within_window' });
    expect(
      checkRefundEligibility('ord_1002', delivered, new Date('2027-01-15T00:00:00Z')),
    ).toMatchObject({ eligible: false, reason: 'outside_window' });
    expect(
      checkRefundEligibility('ord_1001', await findOrderById('ord_1001'), new Date()),
    ).toMatchObject({ eligible: false, reason: 'already_refunded' });
    expect(checkRefundEligibility('ord_9999', null, new Date())).toMatchObject({
      eligible: false,
      reason: 'not_found',
    });
    const cancelled = { ...delivered!, status: 'cancelled' as const };
    expect(
      checkRefundEligibility('ord_1002', cancelled, new Date('2026-12-10T00:00:00Z')).reason,
    ).toBe('cancelled');
  });

  it('is offered to the model as a tool scoped to the sender', async () => {
    const { tools } = createTriageTools(
      'amara@bigcorp.com',
      () => new Date('2026-12-10T00:00:00Z'),
    );
    expect(
      await tools.check_refund_eligibility.execute!({ order_id: 'ord_1002' }, callOptions),
    ).toMatchObject({ eligible: false, reason: 'not_found' });
    expect(
      await tools.check_refund_eligibility.execute!({ order_id: 'ord_1004' }, callOptions),
    ).toMatchObject({ eligible: true });
  });
});
