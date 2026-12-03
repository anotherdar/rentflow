import { mkdirSync } from 'node:fs';
import path from 'node:path';
import {
  drizzle,
  type BetterSQLite3Database,
} from 'drizzle-orm/better-sqlite3';
import type { Database } from 'better-sqlite3';
import * as schema from './schema.js';
import { SqliteDatabase } from './sqlite.js';

export type RentFlowDatabase = BetterSQLite3Database<typeof schema>;

export type DatabaseConnection = {
  db: RentFlowDatabase;
  close: () => void;
};

export function createDatabase(filename: string): DatabaseConnection {
  if (filename !== ':memory:') {
    mkdirSync(path.dirname(path.resolve(filename)), { recursive: true });
  }

  const sqlite = new SqliteDatabase(filename);
  sqlite.exec('PRAGMA foreign_keys = ON');
  sqlite.exec('PRAGMA busy_timeout = 5000');
  if (filename !== ':memory:') {
    sqlite.exec('PRAGMA journal_mode = WAL');
  }

  return {
    db: drizzle(sqlite as unknown as Database, { schema }),
    close() {
      sqlite.close();
    },
  };
}
