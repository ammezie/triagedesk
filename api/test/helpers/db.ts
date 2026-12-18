import { sql } from 'drizzle-orm';
import { db } from '../../src/db/client.js';

// Empties every table you created, whatever your schema looks like.
export async function resetDatabase() {
  const result = await db.execute<{ tablename: string }>(
    sql`select tablename from pg_tables where schemaname = 'public'`,
  );
  const rows = 'rows' in result ? result.rows : (result as unknown as { tablename: string }[]);
  const tables = rows.map((row) => `"${row.tablename}"`);
  if (tables.length > 0)
    await db.execute(sql.raw(`truncate ${tables.join(', ')} restart identity cascade`));
}
