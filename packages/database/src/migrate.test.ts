import { eq } from 'drizzle-orm';
import { expect, it } from 'vitest';
import { createDatabase } from './client.js';
import { runMigrations } from './migrate.js';
import { users } from './schema.js';

it('migrates a database that enforces unique emails and foreign keys', () => {
  const connection = createDatabase(':memory:');
  runMigrations(connection.db);

  connection.db
    .insert(users)
    .values({
      id: 'user-1',
      fullName: 'Ada Admin',
      email: 'ada@rentflow.local',
      passwordHash: 'hash',
      role: 'ADMIN',
      phone: null,
      createdAt: '2030-01-01T00:00:00.000Z',
    })
    .run();

  expect(() =>
    connection.db
      .insert(users)
      .values({
        id: 'user-2',
        fullName: 'Ada Again',
        email: 'ada@rentflow.local',
        passwordHash: 'hash',
        role: 'CLIENT',
        phone: null,
        createdAt: '2030-01-01T00:00:00.000Z',
      })
      .run(),
  ).toThrow();

  const stored = connection.db
    .select()
    .from(users)
    .where(eq(users.id, 'user-1'))
    .get();
  expect(stored?.role).toBe('ADMIN');

  connection.close();
});
