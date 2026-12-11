import { QueryClient } from '@tanstack/react-query';
import {
  createContext,
  createElement,
  useContext,
  useMemo,
  type ReactNode,
} from 'react';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export type UploadFile =
  | File
  | Blob
  | { uri: string; name: string; type: string };

export type MutationHandlers<TData, TVariables> = {
  onSuccess?: (data: TData, variables: TVariables) => void | Promise<void>;
  onError?: (error: Error) => void;
};

export type RentflowClientConfig = {
  baseUrl: string;
  getToken: () => string | null;
  onUnauthorized: () => void;
};

type JsonCall = {
  method?: string;
  body?: unknown;
};

export type RentflowClient = {
  request<T>(path: string, options?: JsonCall): Promise<T>;
  publicRequest<T>(path: string, options?: JsonCall): Promise<T>;
  requestVoid(
    path: string,
    options: JsonCall,
    session: 'clear' | 'keep',
  ): Promise<void>;
  sendForm<T>(path: string, method: string, form: FormData): Promise<T>;
  fetchBlob(path: string): Promise<Blob>;
  mediaUrl(url: string | null): string | null;
};

type ErrorBody = {
  error: {
    code: string;
    message: string;
  };
};

function isApiErrorBody(payload: unknown): payload is ErrorBody {
  if (typeof payload !== 'object' || payload === null) return false;
  if (!('error' in payload)) return false;
  const { error } = payload;
  if (typeof error !== 'object' || error === null) return false;
  if (!('code' in error) || !('message' in error)) return false;
  return typeof error.code === 'string' && typeof error.message === 'string';
}

function errorFrom(response: Response, payload: unknown): ApiError {
  if (!isApiErrorBody(payload)) {
    return new ApiError(
      response.status,
      'INVALID_RESPONSE',
      'Error response did not match the API contract',
    );
  }
  return new ApiError(
    response.status,
    payload.error.code,
    payload.error.message,
  );
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new ApiError(
      response.status,
      'INVALID_RESPONSE',
      'Response was not valid JSON',
    );
  }
}

function requireJson<T>(response: Response, payload: unknown): T {
  if (payload === null) {
    throw new ApiError(
      response.status,
      'INVALID_RESPONSE',
      'Expected a JSON body',
    );
  }
  return payload as T;
}

function bearerHeaders(token: string | null): Headers {
  const headers = new Headers();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return headers;
}

async function fetchCall(
  baseUrl: string,
  path: string,
  headers: Headers,
  options: JsonCall,
): Promise<Response> {
  let body: string | undefined;
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(options.body);
  }
  return fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body,
  });
}

export function queryString(
  params: Record<string, string | undefined>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  const text = search.toString();
  if (!text) return '';
  return `?${text}`;
}

export function formBody(
  body: object,
  file: { key: string; file: UploadFile } | null,
  extraFiles: Array<{ key: string; file: UploadFile }> = [],
): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(body)) {
    if (value === undefined || value === null) continue;
    if (typeof value !== 'string' && typeof value !== 'number') {
      throw new Error(`Unexpected form field ${key}`);
    }
    form.append(key, String(value));
  }
  if (file) appendUpload(form, file.key, file.file);
  for (const extra of extraFiles) {
    appendUpload(form, extra.key, extra.file);
  }
  return form;
}

function appendUpload(form: FormData, key: string, file: UploadFile): void {
  if (typeof File !== 'undefined' && file instanceof File) {
    form.append(key, file);
    return;
  }
  if (file instanceof Blob) {
    form.append(key, file);
    return;
  }
  form.append(key, file as unknown as Blob);
}

function rejectUnauthorized(
  response: Response,
  payload: unknown,
  token: string | null,
  onUnauthorized: () => void,
): never {
  if (response.status === 401 && token) onUnauthorized();
  throw errorFrom(response, payload);
}

export function createRentflowClient(
  config: RentflowClientConfig,
): RentflowClient {
  return {
    async request<T>(path: string, options: JsonCall = {}): Promise<T> {
      const token = config.getToken();
      const response = await fetchCall(
        config.baseUrl,
        path,
        bearerHeaders(token),
        options,
      );
      const payload = await parseBody(response);
      if (!response.ok) {
        rejectUnauthorized(response, payload, token, config.onUnauthorized);
      }
      return requireJson(response, payload);
    },
    async publicRequest<T>(path: string, options: JsonCall = {}): Promise<T> {
      const response = await fetchCall(
        config.baseUrl,
        path,
        new Headers(),
        options,
      );
      const payload = await parseBody(response);
      if (!response.ok) throw errorFrom(response, payload);
      return requireJson(response, payload);
    },
    async requestVoid(path, options, session): Promise<void> {
      const token = config.getToken();
      const response = await fetchCall(
        config.baseUrl,
        path,
        bearerHeaders(token),
        options,
      );
      if (response.status === 204) return;
      const payload = await parseBody(response);
      if (!response.ok) {
        if (session === 'keep') throw errorFrom(response, payload);
        rejectUnauthorized(response, payload, token, config.onUnauthorized);
      }
      throw new ApiError(
        response.status,
        'INVALID_RESPONSE',
        'Expected an empty response',
      );
    },
    async sendForm<T>(
      path: string,
      method: string,
      form: FormData,
    ): Promise<T> {
      const token = config.getToken();
      const response = await fetch(`${config.baseUrl}${path}`, {
        method,
        headers: bearerHeaders(token),
        body: form,
      });
      const payload = await parseBody(response);
      if (!response.ok) {
        rejectUnauthorized(response, payload, token, config.onUnauthorized);
      }
      return requireJson(response, payload);
    },
    async fetchBlob(path): Promise<Blob> {
      const token = config.getToken();
      const response = await fetch(`${config.baseUrl}${path}`, {
        headers: bearerHeaders(token),
      });
      if (!response.ok) {
        rejectUnauthorized(
          response,
          await parseBody(response),
          token,
          config.onUnauthorized,
        );
      }
      return response.blob();
    },
    mediaUrl(url) {
      if (!url) return null;
      if (url.startsWith('/')) return `${config.baseUrl}${url}`;
      return url;
    },
  };
}

const ClientContext = createContext<RentflowClient | null>(null);

export function RentflowClientProvider({
  config,
  children,
}: {
  config: RentflowClientConfig;
  children: ReactNode;
}) {
  const client = useMemo(() => createRentflowClient(config), [config]);
  return createElement(ClientContext.Provider, { value: client }, children);
}

export function useRentflowClient(): RentflowClient {
  const client = useContext(ClientContext);
  if (!client) throw new Error('RentflowClientProvider is missing');
  return client;
}

export function useMediaUrl(): (url: string | null) => string | null {
  const client = useRentflowClient();
  return (url) => client.mediaUrl(url);
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        retry: (failureCount, error) => {
          if (error instanceof ApiError && error.status < 500) return false;
          return failureCount < 1;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}
