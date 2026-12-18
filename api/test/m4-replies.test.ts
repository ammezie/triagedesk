import { describe, expect, it } from 'vitest';
import { decision } from './helpers/fixtures.js';
import { finalText, streamedText, streamedToolCall, useModel } from './helpers/model.js';
import { getJson, post, useServer } from './helpers/server.js';

const server = useServer();

async function createTicket() {
  useModel({ doGenerate: [finalText(decision())] });
  const res = await post(`${server.url}/tickets`, {
    customer_email: 'jane@example.com',
    subject: 'Refund still missing',
    body: 'My refund for ord_1001 never arrived.',
  });
  if (res.status !== 201)
    throw new Error(`These tests need POST /tickets from Milestone 3 (got ${res.status})`);
  return (await res.json()) as { ticket: { id: string }; latest_triage: { id: string } };
}

describe('M4 streamed replies', () => {
  it('streams a draft with live tool activity, then saves the exchange and triages again', async () => {
    const created = await createTicket();
    useModel({
      doStream: [
        streamedToolCall('get_order_status', { order_id: 'ord_1001' }),
        streamedText('Hi Jane, your refund was issued on 23 November.'),
      ],
      doGenerate: [finalText(decision({ priority: 'urgent' }))],
    });

    const res = await post(`${server.url}/tickets/${created.ticket.id}/reply`, {
      text: 'Any update on my refund?',
    });
    const stream = await res.text();

    expect(res.headers.get('content-type')).toContain('text/event-stream');
    expect(stream).toContain('"toolName":"get_order_status"');
    expect(stream).toContain('"type":"text-delta"');
    expect(stream.indexOf('"type":"data-saved"')).toBeGreaterThan(
      stream.lastIndexOf('"type":"text-delta"'),
    );
    expect(stream.indexOf('"type":"data-triage"')).toBeGreaterThan(
      stream.indexOf('"type":"data-saved"'),
    );

    const { body } = await getJson(`${server.url}/tickets/${created.ticket.id}`);
    expect(body.messages.map((m: { role: string }) => m.role)).toEqual([
      'customer',
      'customer',
      'assistant',
    ]);
    expect(body.messages[1].body).toContain('Any update on my refund?');
    expect(body.messages[2].body).toContain('your refund was issued on 23 November');
    expect(body.ticket.priority).toBe('urgent');
  });

  it('saves nothing when the browser disconnects mid-reply', async () => {
    const created = await createTicket();
    useModel({
      doStream: [streamedText('word '.repeat(200), 10)],
      doGenerate: [finalText(decision())],
    });

    const controller = new AbortController();
    const res = await post(
      `${server.url}/tickets/${created.ticket.id}/reply`,
      { text: 'Hello?' },
      { signal: controller.signal },
    );
    await res.body!.getReader().read();
    controller.abort();
    await new Promise((resolve) => setTimeout(resolve, 400));

    const { body } = await getJson(`${server.url}/tickets/${created.ticket.id}`);
    expect(body.messages).toHaveLength(1);
    expect(body.latest_triage.id).toBe(created.latest_triage.id);
  });

  it('rejects an empty reply and an unknown ticket', async () => {
    const created = await createTicket();
    expect(
      (await post(`${server.url}/tickets/${created.ticket.id}/reply`, { text: '  ' })).status,
    ).toBe(400);
    expect(
      (
        await post(`${server.url}/tickets/00000000-0000-4000-8000-000000000000/reply`, {
          text: 'Hi',
        })
      ).status,
    ).toBe(404);
  });
});
