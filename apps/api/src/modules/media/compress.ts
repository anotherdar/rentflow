import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import { AppError } from '../../errors.js';

sharp.cache(false);

export const maxInputPixels = 50_000_000;

const sharpInput = {
  failOn: 'warning' as const,
  limitInputPixels: maxInputPixels,
};

export type CompressedImage = {
  body: Buffer;
  mime: string;
};

type ImageKind = 'vehicle' | 'license' | 'signature';

function isPdf(buffer: Buffer): boolean {
  return buffer.subarray(0, 5).toString('latin1') === '%PDF-';
}

function isHeic(buffer: Buffer): boolean {
  if (buffer.length < 12) return false;
  if (buffer.toString('ascii', 4, 8) !== 'ftyp') return false;
  const brands = buffer.toString('ascii', 8, Math.min(buffer.length, 64));
  return /heic|heix|hevc|hevx|heif/.test(brands);
}

function rejectImage(kind: ImageKind): never {
  if (kind === 'license') {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Driver license file type is not supported',
    );
  }
  if (kind === 'signature') {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Signature file type is not supported',
    );
  }
  throw new AppError(
    400,
    'VALIDATION_ERROR',
    'Image must be PNG, JPEG, or WEBP',
  );
}

async function decode(buffer: Buffer, kind: ImageKind) {
  if (buffer.length === 0 || isHeic(buffer)) rejectImage(kind);
  try {
    const image = sharp(buffer, sharpInput).autoOrient();
    const meta = await image.metadata();
    if (
      meta.format !== 'jpeg' &&
      meta.format !== 'png' &&
      meta.format !== 'webp'
    ) {
      rejectImage(kind);
    }
    return { image, format: meta.format };
  } catch (error) {
    if (error instanceof AppError) throw error;
    rejectImage(kind);
  }
}

export async function compressVehicleImage(
  buffer: Buffer,
): Promise<CompressedImage> {
  const { image } = await decode(buffer, 'vehicle');
  try {
    const body = await image
      .resize({
        width: 1280,
        height: 1280,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 75 })
      .toBuffer();
    return { body, mime: 'image/webp' };
  } catch (error) {
    if (error instanceof AppError) throw error;
    rejectImage('vehicle');
  }
}

export async function compressLicenseImage(
  buffer: Buffer,
): Promise<CompressedImage> {
  if (isPdf(buffer)) {
    try {
      const pdf = await PDFDocument.load(buffer);
      return { body: Buffer.from(await pdf.save()), mime: 'application/pdf' };
    } catch {
      rejectImage('license');
    }
  }
  const { image } = await decode(buffer, 'license');
  try {
    const body = await image
      .resize({
        width: 1600,
        height: 1600,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: 80 })
      .toBuffer();
    return { body, mime: 'image/jpeg' };
  } catch (error) {
    if (error instanceof AppError) throw error;
    rejectImage('license');
  }
}

export async function compressSignatureImage(
  buffer: Buffer,
): Promise<CompressedImage> {
  const { image, format } = await decode(buffer, 'signature');
  if (format !== 'png' && format !== 'jpeg') rejectImage('signature');
  try {
    const resized = image.resize({
      width: 220,
      height: 90,
      fit: 'inside',
      withoutEnlargement: true,
    });
    if (format === 'png') {
      return { body: await resized.png().toBuffer(), mime: 'image/png' };
    }
    return {
      body: await resized.jpeg({ quality: 80 }).toBuffer(),
      mime: 'image/jpeg',
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    rejectImage('signature');
  }
}
