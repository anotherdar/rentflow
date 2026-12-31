import { vi } from 'vitest';
import { officeAgency } from './fixtures.js';

export type FetchHandler = {
  method?: string;
  match: (url: string) => boolean;
  status?: number;
  body?: unknown | ((url: string, init?: RequestInit) => unknown);
};

export function installFetch(handlers: FetchHandler[]) {
  const calls: { url: string; init?: RequestInit }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      const method = init?.method ?? 'GET';
      const handler = handlers.find(
        (item) => (item.method ?? 'GET') === method && item.match(url),
      );
      if (!handler && method === 'GET' && url.includes('/agencies/me')) {
        return new Response(JSON.stringify(officeAgency), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (!handler) {
        return new Response(
          JSON.stringify({
            error: {
              code: 'NOT_FOUND',
              message: `No mock for ${method} ${url}`,
            },
          }),
          { status: 404, headers: { 'content-type': 'application/json' } },
        );
      }
      if (handler.status === 204) return new Response(null, { status: 204 });
      const body =
        typeof handler.body === 'function'
          ? handler.body(url, init)
          : handler.body;
      if (body instanceof Blob) {
        return new Response(body, { status: handler.status ?? 200 });
      }
      return new Response(JSON.stringify(body ?? null), {
        status: handler.status ?? 200,
        headers: { 'content-type': 'application/json' },
      });
    }),
  );
  return calls;
}
