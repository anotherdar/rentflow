import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

export function contractPdfPath(
  storageDir: string,
  contractId: string,
): string {
  return path.join(storageDir, 'contracts', `${contractId}.pdf`);
}

function extension(mime: string): string {
  if (mime === 'image/png') return '.png';
  if (mime === 'image/jpeg') return '.jpg';
  if (mime === 'image/webp') return '.webp';
  if (mime === 'application/pdf') return '.pdf';
  return '.bin';
}

export async function writeContractFiles(
  storageDir: string,
  contractId: string,
  files: {
    pdf: Uint8Array;
    license: Buffer;
    licenseMime: string;
    signature: Buffer;
    signatureMime: string;
  },
): Promise<string[]> {
  const contractsDir = path.join(storageDir, 'contracts');
  const licensesDir = path.join(storageDir, 'licenses');
  const signaturesDir = path.join(storageDir, 'signatures');
  await mkdir(contractsDir, { recursive: true });
  await mkdir(licensesDir, { recursive: true });
  await mkdir(signaturesDir, { recursive: true });

  const paths = [
    path.join(contractsDir, `${contractId}.pdf`),
    path.join(licensesDir, `${contractId}${extension(files.licenseMime)}`),
    path.join(signaturesDir, `${contractId}${extension(files.signatureMime)}`),
  ];

  await writeFile(paths[0]!, files.pdf);
  await writeFile(paths[1]!, files.license);
  await writeFile(paths[2]!, files.signature);
  return paths;
}

export async function removeFiles(paths: string[]): Promise<void> {
  await Promise.all(
    paths.map(async (file) => unlink(file).catch(() => undefined)),
  );
}
