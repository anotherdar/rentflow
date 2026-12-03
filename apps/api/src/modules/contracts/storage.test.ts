import { expect, it } from 'vitest';
import { memoryObjectStore, type ObjectStore } from '../media/object-store.js';
import {
  readContractPdf,
  removeFiles,
  writeContractFiles,
  type StoredRef,
} from './storage.js';

const contractId = 'contract-1';

function files() {
  return {
    pdf: new Uint8Array([1, 2, 3]),
    license: Buffer.from('license'),
    licenseMime: 'image/png',
    signature: Buffer.from('signature'),
    signatureMime: 'image/png',
  };
}

function storedRefs(): StoredRef[] {
  return [
    { bucket: 'contracts', key: `${contractId}.pdf` },
    { bucket: 'licenses', key: contractId },
    { bucket: 'signatures', key: contractId },
  ];
}

function storeThatFailsRemove(): ObjectStore {
  const store = memoryObjectStore();
  return {
    put: store.put.bind(store),
    get: store.get.bind(store),
    async remove() {
      throw new Error('storage unavailable');
    },
  };
}

it('writes and reads a contract pdf', async () => {
  const store = memoryObjectStore();
  await writeContractFiles(store, contractId, files());
  await expect(readContractPdf(store, contractId)).resolves.toEqual(
    Buffer.from([1, 2, 3]),
  );
});

it('removes every stored contract file', async () => {
  const store = memoryObjectStore();
  await writeContractFiles(store, contractId, files());
  await removeFiles(store, storedRefs());
  await expect(readContractPdf(store, contractId)).resolves.toBeNull();
});

it('throws when one stored file cannot be removed', async () => {
  await expect(
    removeFiles(storeThatFailsRemove(), [
      { bucket: 'contracts', key: `${contractId}.pdf` },
    ]),
  ).rejects.toThrow('storage unavailable');
});

it('reports every failed removal', async () => {
  try {
    await removeFiles(storeThatFailsRemove(), storedRefs());
  } catch (error) {
    expect(error).toBeInstanceOf(AggregateError);
    if (!(error instanceof AggregateError)) throw error;
    expect(error.errors).toHaveLength(3);
    return;
  }
  throw new Error('expected removal to fail');
});
