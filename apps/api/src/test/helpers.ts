import { randomUUID } from 'node:crypto';
import { agencies, users, vehicleCategories } from '@rentflow/database';
import { eq } from 'drizzle-orm';
import type { UserRole, VehicleCategoryStatus } from '@rentflow/shared';
import { afterEach } from 'vitest';
import { buildApp, type BuildAppOptions } from '../app.js';
import { memoryObjectStore } from '../modules/media/object-store.js';
import { hashPassword } from '../security/password.js';
import type { AppInstance } from '../types.js';

export const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

export type TestContext = {
  app: AppInstance;
};

export async function createTestContext(
  options: BuildAppOptions = {},
): Promise<TestContext> {
  const app = await buildApp({
    databaseUrl: ':memory:',
    jwtSecret: 'test-secret',
    objectStore: memoryObjectStore(),
    swagger: false,
    logger: false,
    ...options,
  });

  return { app };
}

export function useTestApp(): { current: () => Promise<TestContext> } {
  let context: TestContext | undefined;

  afterEach(async () => {
    if (!context) return;
    await context.app.close();
    context = undefined;
  });

  return {
    async current() {
      context = await createTestContext();
      return context;
    },
  };
}

export async function insertAgency(
  app: AppInstance,
  input: { name?: string; slug?: string } = {},
): Promise<string> {
  const id = randomUUID();
  const slug = input.slug ?? `agency-${id.slice(0, 8)}`;
  await app.db.insert(agencies).values({
    id,
    name: input.name ?? `Agency ${id.slice(0, 8)}`,
    slug,
    phone: '809-555-0100',
    email: `${slug}@rentflow.local`,
    address: 'Calle 1',
    city: 'Santo Domingo',
    hours: '8-18',
    logoUrl: '',
    createdAt: new Date().toISOString(),
  });
  return id;
}

export async function insertCategory(
  app: AppInstance,
  input: {
    name?: string;
    status?: VehicleCategoryStatus;
    description?: string;
    agencyId?: string;
  } = {},
): Promise<string> {
  const id = randomUUID();
  const agencyId = input.agencyId ?? (await defaultAgencyId(app));
  await app.db.insert(vehicleCategories).values({
    id,
    agencyId,
    name: input.name ?? 'Sedan',
    description: input.description ?? '',
    status: input.status ?? 'ACTIVE',
    createdAt: new Date().toISOString(),
  });
  return id;
}

export async function testAgencyId(app: AppInstance): Promise<string> {
  return defaultAgencyId(app);
}

export async function grantFleet(
  app: AppInstance,
  agencyId: string,
): Promise<void> {
  await app.db
    .update(agencies)
    .set({
      plan: 'FLEET',
      billingCycle: 'MONTHLY',
      planEndsAt: '2099-12-31',
    })
    .where(eq(agencies.id, agencyId));
}

async function defaultAgencyId(app: AppInstance): Promise<string> {
  const [row] = await app.db
    .select({ id: agencies.id })
    .from(agencies)
    .limit(1);
  if (row) return row.id;
  return insertAgency(app);
}

export async function insertUser(
  app: AppInstance,
  input: {
    email: string;
    password: string;
    role: UserRole;
    fullName?: string;
    agencyId?: string | null;
  },
) {
  const agencyId =
    input.role === 'CLIENT' || input.role === 'OWNER'
      ? null
      : input.agencyId === null
        ? null
        : (input.agencyId ?? (await defaultAgencyId(app)));
  const [user] = await app.db
    .insert(users)
    .values({
      id: randomUUID(),
      fullName: input.fullName ?? 'Test User',
      email: input.email.toLowerCase(),
      passwordHash: await hashPassword(input.password),
      role: input.role,
      agencyId,
      phone: null,
      createdAt: new Date().toISOString(),
    })
    .returning();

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
