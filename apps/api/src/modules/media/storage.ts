import { mkdir, readdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { AppError } from '../../errors.js';

const extensions: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
};

const mimes: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
};

export function extensionForImage(mime: string): string {
  const extension = extensions[mime];
  if (!extension) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Image must be PNG, JPEG, or WEBP',
    );
  }
  return extension;
}

async function directoryFiles(
  storageDir: string,
  folder: string,
): Promise<string[]> {
  try {
    return await readdir(path.join(storageDir, folder));
  } catch {
    return [];
  }
}

export async function removeStoredImage(
  storageDir: string,
  folder: string,
  id: string,
): Promise<void> {
  const dir = path.join(storageDir, folder);
  const names = await directoryFiles(storageDir, folder);
  await Promise.all(
    names
      .filter((name) => name.startsWith(`${id}.`))
      .map((name) => unlink(path.join(dir, name)).catch(() => undefined)),
  );
}

export async function writeStoredImage(
  storageDir: string,
  folder: string,
  id: string,
  buffer: Buffer,
  mime: string,
): Promise<void> {
  const extension = extensionForImage(mime);
  const dir = path.join(storageDir, folder);
  await mkdir(dir, { recursive: true });
  await removeStoredImage(storageDir, folder, id);
  await writeFile(path.join(dir, `${id}${extension}`), buffer);
}

export async function findStoredImage(
  storageDir: string,
  folder: string,
  id: string,
): Promise<{ filePath: string; mime: string } | null> {
  const names = await directoryFiles(storageDir, folder);
  const name = names.find((entry) => {
    const extension = path.extname(entry);
    return entry === `${id}${extension}` && mimes[extension];
  });
  if (!name) return null;
  const mime = mimes[path.extname(name)];
  if (!mime) return null;
  return { filePath: path.join(storageDir, folder, name), mime };
}
