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
  const refs: StoredRef[] = [
    { bucket: 'contracts', key: contractPdfKey(contractId) },
    { bucket: 'licenses', key: contractId },
    { bucket: 'signatures', key: contractId },
  ];
  await store.put(refs[0]!.bucket, refs[0]!.key, files.pdf, 'application/pdf');
  await store.put(
    refs[1]!.bucket,
    refs[1]!.key,
    files.license,
    files.licenseMime,
  );
  await store.put(
    refs[2]!.bucket,
    refs[2]!.key,
    files.signature,
    files.signatureMime,
  );
  return refs;
}

export async function readContractPdf(
  store: ObjectStore,
  contractId: string,
): Promise<Buffer | null> {
  const file = await store.get('contracts', contractPdfKey(contractId));
  return file?.body ?? null;
}

export async function removeFiles(
  store: ObjectStore,
  refs: StoredRef[],
): Promise<void> {
  await Promise.all(
    refs.map(async (file) => {
      await store.remove(file.bucket, file.key).catch(() => undefined);
    }),
  );
}
