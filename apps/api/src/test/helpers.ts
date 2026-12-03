import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { users, vehicleCategories } from '@rentflow/database';
import type { UserRole, VehicleCategoryStatus } from '@rentflow/shared';
import { afterEach } from 'vitest';
import { buildApp, type BuildAppOptions } from '../app.js';
import { hashPassword } from '../security/password.js';
import type { AppInstance } from '../types.js';

export const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

export type TestContext = {
  app: AppInstance;
  storageDir: string;
};

export function createTestContext(options: BuildAppOptions = {}): TestContext {
  const storageDir = mkdtempSync(join(tmpdir(), 'rentflow-'));
  const app = buildApp({
    databasePath: ':memory:',
    jwtSecret: 'test-secret',
    storageDir,
    swagger: false,
    logger: false,
    ...options,
  });

  return { app, storageDir };
}

export function useTestApp(): { current: () => TestContext } {
  let context: TestContext | undefined;

  afterEach(async () => {
    if (!context) return;
    await context.app.close();
    rmSync(context.storageDir, { recursive: true, force: true });
    context = undefined;
  });

  return {
    current() {
      context = createTestContext();
      return context;
    },
  };
}

export function insertCategory(
  app: AppInstance,
  input: {
    name?: string;
    status?: VehicleCategoryStatus;
    description?: string;
  } = {},
): string {
  const id = randomUUID();
  app.db
    .insert(vehicleCategories)
    .values({
      id,
      name: input.name ?? 'Sedan',
      description: input.description ?? '',
      status: input.status ?? 'ACTIVE',
      createdAt: new Date().toISOString(),
    })
    .run();
  return id;
}

export async function insertUser(
  app: AppInstance,
  input: { email: string; password: string; role: UserRole; fullName?: string },
) {
  const user = app.db
    .insert(users)
    .values({
      id: randomUUID(),
      fullName: input.fullName ?? 'Test User',
      email: input.email.toLowerCase(),
      passwordHash: await hashPassword(input.password),
      role: input.role,
      phone: null,
      createdAt: new Date().toISOString(),
    })
    .returning()
    .get();

  if (!user) throw new Error('user insert failed');
  return user;
}

export async function login(
  app: AppInstance,
  email: string,
  password: string,
): Promise<string> {
  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email, password },
  });

  if (response.statusCode !== 200) {
    throw new Error(`login failed: ${response.body}`);
  }

  return response.json().accessToken as string;
}

export function bearer(token: string): { authorization: string } {
  return { authorization: `Bearer ${token}` };
}

export function multipart(
  parts: Array<{
    name: string;
    value: string | Buffer;
    filename?: string;
    mime?: string;
  }>,
) {
  const boundary = '----rentflowtest';
  const chunks: Buffer[] = [];

  for (const part of parts) {
    chunks.push(Buffer.from(`--${boundary}\r\n`));
    if (typeof part.value === 'string') {
      chunks.push(
        Buffer.from(
          `Content-Disposition: form-data; name="${part.name}"\r\n\r\n${part.value}\r\n`,
        ),
      );
      continue;
    }

    chunks.push(
      Buffer.from(
        `Content-Disposition: form-data; name="${part.name}"; filename="${part.filename ?? 'upload.bin'}"\r\n` +
          `Content-Type: ${part.mime ?? 'application/octet-stream'}\r\n\r\n`,
      ),
    );
    chunks.push(part.value);
    chunks.push(Buffer.from('\r\n'));
  }

  chunks.push(Buffer.from(`--${boundary}--\r\n`));
  return {
    payload: Buffer.concat(chunks),
    headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
  };
}
