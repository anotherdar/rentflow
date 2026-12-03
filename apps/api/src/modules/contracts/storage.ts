import type { ObjectStore } from '../media/object-store.js';

export type StoredRef = {
  bucket: string;
  key: string;
};

export function contractPdfKey(contractId: string): string {
  return `${contractId}.pdf`;
}

export async function writeContractFiles(
  store: ObjectStore,
  contractId: string,
  files: {
    pdf: Uint8Array;
    license: Buffer;
    licenseMime: string;
    signature: Buffer;
    signatureMime: string;
  },
): Promise<StoredRef[]> {
  const pdf: StoredRef = {
    bucket: 'contracts',
    key: contractPdfKey(contractId),
  };
  const license: StoredRef = { bucket: 'licenses', key: contractId };
  const signature: StoredRef = { bucket: 'signatures', key: contractId };
  await store.put(pdf.bucket, pdf.key, files.pdf, 'application/pdf');
  await store.put(
    license.bucket,
    license.key,
    files.license,
    files.licenseMime,
  );
  await store.put(
    signature.bucket,
    signature.key,
    files.signature,
    files.signatureMime,
  );
  return [pdf, license, signature];
}

export async function readContractPdf(
  store: ObjectStore,
  contractId: string,
): Promise<Buffer | null> {
  const file = await store.get('contracts', contractPdfKey(contractId));
  if (!file) return null;
  return file.body;
}

export async function removeFiles(
  store: ObjectStore,
  refs: StoredRef[],
): Promise<void> {
  const failures: unknown[] = [];
  await Promise.all(
    refs.map(async (file) => {
      try {
        await store.remove(file.bucket, file.key);
      } catch (error) {
        failures.push(error);
      }
    }),
  );
  if (failures.length === 0) return;
  if (failures.length === 1) throw removalFailure(failures[0]);
  throw new AggregateError(failures, 'Could not remove contract files');
}

function removalFailure(failure: unknown): Error {
  if (failure instanceof Error) return failure;
  return new Error('Could not remove contract file', { cause: failure });
}
