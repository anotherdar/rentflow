import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '../../errors.js';

export const maxStoredObjectBytes = 10 * 1024 * 1024;

export type StoredObject = {
  body: Buffer;
  mime: string;
};

export type ObjectStore = {
  put(
    bucket: string,
    key: string,
    body: Uint8Array,
    mime: string,
  ): Promise<void>;
  get(bucket: string, key: string): Promise<StoredObject | null>;
  remove(bucket: string, key: string): Promise<void>;
};

export const storageBuckets = [
  'vehicles',
  'documents',
  'contracts',
  'licenses',
  'signatures',
  'agencies',
] as const;

export function memoryObjectStore(): ObjectStore {
  const files = new Map<string, StoredObject>();
  const id = (bucket: string, key: string) => `${bucket}/${key}`;
  return {
    async put(bucket, key, body, mime) {
      rejectOversized(body);
      files.set(id(bucket, key), { body: Buffer.from(body), mime });
    },
    async get(bucket, key) {
      const file = files.get(id(bucket, key));
      if (!file) return null;
      return { body: Buffer.from(file.body), mime: file.mime };
    },
    async remove(bucket, key) {
      files.delete(id(bucket, key));
    },
  };
}

function supabaseClient(url: string, serviceRoleKey: string): SupabaseClient {
  if (!url || !serviceRoleKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required');
  }
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function missingObject(error: {
  message: string;
  statusCode?: string | number;
}): boolean {
  const status = String(error.statusCode ?? '');
  return status === '404' || error.message.toLowerCase().includes('not found');
}

export function supabaseObjectStore(
  url: string,
  serviceRoleKey: string,
): ObjectStore {
  const client = supabaseClient(url, serviceRoleKey);
  return {
    async put(bucket, key, body, mime) {
      rejectOversized(body);
      const { error } = await client.storage.from(bucket).upload(key, body, {
        contentType: mime,
        upsert: true,
      });
      if (error) throw error;
    },
    async get(bucket, key) {
      const { data, error } = await client.storage.from(bucket).download(key);
      if (error) {
        if (missingObject(error)) return null;
        throw error;
      }
      return {
        body: Buffer.from(await data.arrayBuffer()),
        mime: data.type || 'application/octet-stream',
      };
    },
    async remove(bucket, key) {
      const { error } = await client.storage.from(bucket).remove([key]);
      if (error && !missingObject(error)) throw error;
    },
  };
}

export async function ensureStorageBuckets(
  url: string,
  serviceRoleKey: string,
): Promise<void> {
  const client = supabaseClient(url, serviceRoleKey);
  const bucketOptions = {
    public: false,
    fileSizeLimit: maxStoredObjectBytes,
  };
  for (const bucket of storageBuckets) {
    const created = await client.storage.createBucket(bucket, bucketOptions);
    if (!created.error) continue;
    const status = String(created.error.statusCode ?? '');
    const message = created.error.message.toLowerCase();
    if (status === '409' || message.includes('already exists')) {
      const updated = await client.storage.updateBucket(bucket, bucketOptions);
      if (updated.error) {
        throw new Error(
          `Could not set the 10MB limit on storage bucket ${bucket}: ${updated.error.message}`,
        );
      }
      continue;
    }
    throw new Error(
      `Could not create storage bucket ${bucket}: ${created.error.message}`,
    );
  }
}

function rejectOversized(body: Uint8Array): void {
  if (body.byteLength <= maxStoredObjectBytes) return;
  throw new AppError(413, 'FILE_TOO_LARGE', 'Upload exceeds the 10MB limit');
}
