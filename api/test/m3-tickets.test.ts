import { APICallError } from 'ai';
import { describe, expect, it } from 'vitest';
import { decision } from './helpers/fixtures.js';
import { finalText, toolCalls, useModel } from './helpers/model.js';
import { getJson, post, useServer } from './helpers/server.js';

const server = useServer();
const newTicket = {
  customer_email: 'Jane@Example.com',
  subject: 'Refund still missing',
  body: 'My refund for ord_1001 never arrived.',
};

const providerDown = () =>
  useModel({
    doGenerate: async () => {
      throw new APICallError({
        message: 'rate limited',
        url: 'x',
        requestBodyValues: {},
        statusCode: 429,
        isRetryable: false,
      });
    },
  });

describe('M3 creating and reading tickets', () => {
  it('stores a ticket, triages it, and keeps the run with its evidence', async () => {
    useModel({
      doGenerate: [
        toolCalls(
          { name: 'lookup_customer' },
          { name: 'get_order_status', input: { order_id: 'ord_1001' } },
        ),
        toolCalls({ name: 'escalate_to_human', input: { reason: 'Refund missing' } }),
        finalText(decision()),
      ],
    });

    const res = await post(`${server.url}/tickets`, newTicket);
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.triage_failed).toBe(false);
    expect(body.ticket).toMatchObject({
      customer_email: 'jane@example.com',
      subject: 'Refund still missing',
      status: 'needs_human',
      category: 'billing',
      priority: 'high',
    });
    expect(body.messages).toHaveLength(1);
    expect(body.messages[0]).toMatchObject({ role: 'customer' });
    expect(body.messages[0].body).toContain('My refund for ord_1001 never arrived.');
    expect(body.latest_triage.decision.needs_human).toBe(true);
    expect(body.latest_triage.escalated_by_tool).toBe(true);
    expect(body.latest_triage.tools.map((t: { tool: string }) => t.tool)).toEqual([
      'lookup_customer',
      'get_order_status',
      'escalate_to_human',
    ]);

    const { status, body: detail } = await getJson(`${server.url}/tickets/${body.ticket.id}`);
    expect(status).toBe(200);
    const { triage_failed: _flag, ...created } = body;
    expect(detail).toEqual(created);
  });

  it('lists tickets, most recently updated first', async () => {
    useModel({
      doGenerate: [
        finalText(decision()),
        finalText(decision({ category: 'shipping' })),
        finalText(decision()),
      ],
    });
    const first = await (await post(`${server.url}/tickets`, newTicket)).json();
    await post(`${server.url}/tickets`, { ...newTicket, subject: 'Second' });
    await post(`${server.url}/tickets/${first.ticket.id}/triage`, {});

    const { body } = await getJson(`${server.url}/tickets`);
    expect(body.tickets.map((t: { subject: string }) => t.subject)).toEqual([
      'Refund still missing',
      'Second',
    ]);
  });
});

describe('M3 failures', () => {
  it('keeps the ticket but saves no run when the provider fails, and lets triage be retried', async () => {
    providerDown();
    const res = await post(`${server.url}/tickets`, newTicket);
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.triage_failed).toBe(true);
    expect(body.ticket.status).toBe('open');
    expect(body.latest_triage).toBeNull();
    expect(body.messages).toHaveLength(1);

    providerDown();
    const failed = await post(`${server.url}/tickets/${body.ticket.id}/triage`, {});
    expect(failed.status).toBe(502);
    expect(await failed.json()).toMatchObject({ error: 'provider_error' });

    useModel({ doGenerate: [finalText(decision({ category: 'shipping' }))] });
    const retried = await post(`${server.url}/tickets/${body.ticket.id}/triage`, {});
    expect(retried.status).toBe(200);
    expect((await retried.json()).ticket).toMatchObject({
      status: 'triaged',
      category: 'shipping',
    });
  });

  it('answers with stable error codes', async () => {
    const bad = await post(`${server.url}/tickets`, {
      customer_email: 'not-an-email',
      subject: '',
      body: '',
    });
    expect(bad.status).toBe(400);
    expect(await bad.json()).toMatchObject({
      error: 'invalid_request',
      message: expect.any(String),
    });

    const missing = await getJson(`${server.url}/tickets/00000000-0000-4000-8000-000000000000`);
    expect(missing.status).toBe(404);
    expect(missing.body).toMatchObject({ error: 'not_found' });

    const malformed = await fetch(`${server.url}/tickets`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"oops"',
    });
    expect(malformed.status).toBe(400);
    expect(await malformed.json()).toMatchObject({ error: 'invalid_json' });
  });
});

describe('M3 the conversation', () => {
  it('triages the whole thread again when the customer writes back', async () => {
    useModel({ doGenerate: [finalText(decision())] });
    const created = await (await post(`${server.url}/tickets`, newTicket)).json();

    const model = useModel({ doGenerate: [finalText(decision({ priority: 'urgent' }))] });
    const res = await post(`${server.url}/tickets/${created.ticket.id}/messages`, {
      body: 'Still nothing, this is urgent.',
    });
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.messages.map((m: { role: string }) => m.role)).toEqual(['customer', 'customer']);
    expect(body.ticket.priority).toBe('urgent');
    // The model sees the whole thread, with every customer message delimited.
    const user = model.doGenerateCalls[0]!.prompt.filter((m) => m.role === 'user');
    const sent = JSON.stringify(user);
    expect(sent).toContain('My refund for ord_1001 never arrived.');
    expect(sent).toContain('Still nothing, this is urgent.');
    expect(sent.match(/<customer_message>/g)).toHaveLength(2);
  });

  it('closes a ticket without touching its messages, and closing twice changes nothing', async () => {
    useModel({ doGenerate: [finalText(decision())] });
    const created = await (await post(`${server.url}/tickets`, newTicket)).json();

    const closed = await (
      await post(`${server.url}/tickets/${created.ticket.id}/close`, {})
    ).json();
    const again = await (await post(`${server.url}/tickets/${created.ticket.id}/close`, {})).json();

    expect(closed.status).toBe('closed');
    expect(again).toEqual(closed);
    const { body } = await getJson(`${server.url}/tickets/${created.ticket.id}`);
    expect(body.messages).toHaveLength(1);
  });
});
