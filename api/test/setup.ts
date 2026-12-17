import { afterEach, vi } from 'vitest';
import { resetModel } from './helpers/model.js';

// Every test runs against an in-memory PostgreSQL (PGlite) with YOUR migrations
// from api/drizzle, and a scripted model instead of a real provider.
vi.mock('../src/db/client.js', async () => {
  const { existsSync } = await import('node:fs');
  const { PGlite } = await import('@electric-sql/pglite');
  const { drizzle } = await import('drizzle-orm/pglite');
  const { migrate } = await import('drizzle-orm/pglite/migrator');
  const schema = await import('../src/db/schema.js');
  const client = new PGlite();
  const db = drizzle(client, { schema });
  if (existsSync('drizzle/meta/_journal.json')) await migrate(db, { migrationsFolder: 'drizzle' });
  return { db, pool: { end: async () => {} } };
});

vi.mock('../src/ai/provider.js', async () => {
  const { currentModel } = await import('./helpers/model.js');
  return { getModel: () => currentModel() };
});

afterEach(() => resetModel());
