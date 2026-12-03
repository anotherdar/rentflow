import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, createQueryClient, createRentflowClient } from './client.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

function clientWith(token: string | null) {
  let unauthorized = 0;
  const calls: { url: string; init?: RequestInit }[] = [];
  const client = createRentflowClient({
    baseUrl: 'http://localhost:3001',
    getToken: () => token,
    onUnauthorized: () => {
      unauthorized += 1;
    },
  });
  return {
    client,
    calls,
    unauthorized: () => unauthorized,
    stub(response: Response) {
      vi.stubGlobal(
        'fetch',
        vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
          calls.push({ url: String(input), init });
          return response;
        }),
      );
    },
  };
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

it('sends the bearer token and reads a JSON body', async () => {
  const harness = clientWith('token-1');
  harness.stub(json(200, { id: 'user-1' }));
  const body = await harness.client.request<{ id: string }>('/api/v1/users/me');
  expect(body).toEqual({ id: 'user-1' });
  expect(harness.calls[0]?.url).toBe('http://localhost:3001/api/v1/users/me');
  expect(harness.calls[0]?.init?.headers).toBeInstanceOf(Headers);
  const headers = harness.calls[0]?.init?.headers as Headers;
  expect(headers.get('Authorization')).toBe('Bearer token-1');
});

it('leaves the public call unauthenticated', async () => {
  const harness = clientWith('token-1');
  harness.stub(json(200, { accessToken: 'next' }));
  await harness.client.publicRequest('/api/v1/auth/login', {
    method: 'POST',
    body: { email: 'a@b.c', password: 'secret' },
  });
  const headers = harness.calls[0]?.init?.headers as Headers;
  expect(headers.get('Authorization')).toBeNull();
  expect(headers.get('Content-Type')).toBe('application/json');
});

it('clears the session on an authenticated 401', async () => {
  const harness = clientWith('token-1');
  harness.stub(
    json(401, { error: { code: 'UNAUTHORIZED', message: 'Expired' } }),
  );
  await expect(
    harness.client.request('/api/v1/users/me'),
  ).rejects.toMatchObject({
    status: 401,
    code: 'UNAUTHORIZED',
    message: 'Expired',
  });
  expect(harness.unauthorized()).toBe(1);
});

it('keeps the session when the password change is rejected', async () => {
  const harness = clientWith('token-1');
  harness.stub(
    json(401, { error: { code: 'UNAUTHORIZED', message: 'Wrong password' } }),
  );
  await expect(
    harness.client.requestVoid(
      '/api/v1/users/me/password',
      { method: 'PATCH', body: { currentPassword: 'a', newPassword: 'b' } },
      'keep',
    ),
  ).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  expect(harness.unauthorized()).toBe(0);
});

it('accepts an empty delete response', async () => {
  const harness = clientWith('token-1');
  harness.stub(new Response(null, { status: 204 }));
  await expect(
    harness.client.requestVoid(
      '/api/v1/vehicles/v1',
      { method: 'DELETE' },
      'clear',
    ),
  ).resolves.toBeUndefined();
});

it('rejects a JSON call that is not JSON', async () => {
  const harness = clientWith(null);
  harness.stub(new Response('nope', { status: 200 }));
  await expect(
    harness.client.request('/api/v1/vehicles'),
  ).rejects.toMatchObject({
    code: 'INVALID_RESPONSE',
    message: 'Response was not valid JSON',
  });
});

it('rejects an error body that misses the contract', async () => {
  const harness = clientWith('token-1');
  harness.stub(json(500, { message: 'nope' }));
  await expect(
    harness.client.request('/api/v1/vehicles'),
  ).rejects.toBeInstanceOf(ApiError);
});

it('prefixes app-relative media and leaves absolute urls alone', () => {
  const harness = clientWith(null);
  expect(harness.client.mediaUrl('/api/v1/vehicles/1/image')).toBe(
    'http://localhost:3001/api/v1/vehicles/1/image',
  );
  expect(harness.client.mediaUrl('https://cdn.example/car.jpg')).toBe(
    'https://cdn.example/car.jpg',
  );
  expect(harness.client.mediaUrl(null)).toBeNull();
});

it('does not retry client errors and retries a server error once', () => {
  const queryClient = createQueryClient();
  const retry = queryClient.getDefaultOptions().queries?.retry;
  if (typeof retry !== 'function') throw new Error('retry is not configured');
  expect(retry(0, new ApiError(404, 'NOT_FOUND', 'missing'))).toBe(false);
  expect(retry(0, new ApiError(500, 'SERVER', 'down'))).toBe(true);
  expect(retry(1, new ApiError(500, 'SERVER', 'down'))).toBe(false);
  expect(queryClient.getDefaultOptions().mutations?.retry).toBe(false);
  expect(queryClient.getDefaultOptions().queries?.staleTime).toBe(15_000);
});
