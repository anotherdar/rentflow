import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator';
import { drizzle as drizzlePostgres } from 'drizzle-orm/postgres-js';
import { migrate as migratePostgres } from 'drizzle-orm/postgres-js/migrator';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { migrationsFolder } from './migrate.js';
import * as schema from './schema.js';

export type RentFlowDatabase = PostgresJsDatabase<typeof schema>;

export type DatabaseConnection = {
  db: RentFlowDatabase;
  migrate: () => Promise<void>;
  close: () => Promise<void>;
};

export async function createDatabase(
  connectionString: string,
): Promise<DatabaseConnection> {
  if (connectionString === ':memory:') {
    const client = await PGlite.create();
    const db = drizzlePglite(client, { schema });
    return {
      db: db as unknown as RentFlowDatabase,
      async migrate() {
        await migratePglite(db, { migrationsFolder });
      },
      async close() {
        await client.close();
      },
    };
  }

  const sql = postgres(connectionString, { max: 10, prepare: false });
  const db = drizzlePostgres(sql, { schema });
  return {
    db,
    async migrate() {
      await migratePostgres(db, { migrationsFolder });
    },
    async close() {
      await sql.end({ timeout: 5 });
    },
  };
}
