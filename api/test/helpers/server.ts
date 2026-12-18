import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import { createApp } from '../../src/app.js';
import { resetDatabase } from './db.js';

export function useServer() {
  let server: ReturnType<ReturnType<typeof createApp>['listen']>;
  const ctx = { url: '' };
  beforeAll(async () => {
    server = createApp().listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    ctx.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));
  beforeEach(resetDatabase);
  return ctx;
}

export function post(url: string, body: unknown, init: RequestInit = {}) {
  return fetch(url, {
    ...init,
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    },
    body: JSON.stringify(body),
  });
}

export async function getJson(url: string) {
  const res = await fetch(url);
  return { status: res.status, body: await res.json() };
}
