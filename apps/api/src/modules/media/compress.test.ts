import sharp from 'sharp';
import { expect, it } from 'vitest';
import { AppError } from '../../errors.js';
import { maxStoredObjectBytes } from './object-store.js';
import {
  compressLicenseImage,
  compressVehicleImage,
  maxInputPixels,
} from './compress.js';

async function jpeg(width: number, height: number, quality = 95) {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 40, g: 80, b: 120 },
    },
  })
    .jpeg({ quality })
    .toBuffer();
}

function pngClaimingPixels(width: number, height: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), 8 + data.length);
    return out;
  };
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let i = 0; i < 8; i += 1) {
      const mask = -(crc & 1);
      crc = (crc >>> 1) ^ (0xedb88320 & mask);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

it('shrinks a large JPEG under the stored size cap', async () => {
  const input = await jpeg(2400, 1800);
  const output = await compressVehicleImage(input);
  expect(output.mime).toBe('image/webp');
  expect(output.body.byteLength).toBeLessThan(input.byteLength);
  expect(output.body.byteLength).toBeLessThanOrEqual(maxStoredObjectBytes);
  const meta = await sharp(output.body).metadata();
  expect(Math.max(meta.width ?? 0, meta.height ?? 0)).toBeLessThanOrEqual(1280);
});

it('orients a sideways JPEG and strips EXIF', async () => {
  const upright = await jpeg(40, 20, 90);
  const sideways = await sharp(upright)
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();
  const output = await compressLicenseImage(sideways);
  const meta = await sharp(output.body).metadata();
  expect(meta.width).toBe(20);
  expect(meta.height).toBe(40);
  expect(meta.orientation).toBeUndefined();
  expect(meta.exif).toBeUndefined();
});

it('rejects an image over the pixel cap', async () => {
  const side = Math.ceil(Math.sqrt(maxInputPixels)) + 1;
  await expect(
    compressVehicleImage(pngClaimingPixels(side, side)),
  ).rejects.toBeInstanceOf(AppError);
});

it('rejects a fake PDF license', async () => {
  await expect(
    compressLicenseImage(Buffer.from('%PDF-not-a-real-pdf')),
  ).rejects.toBeInstanceOf(AppError);
});

it('rejects HEIC', async () => {
  const heic = Buffer.from([
    0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63,
    0x00, 0x00, 0x00, 0x00, 0x68, 0x65, 0x69, 0x63, 0x6d, 0x69, 0x66, 0x31,
  ]);
  await expect(compressVehicleImage(heic)).rejects.toBeInstanceOf(AppError);
  await expect(compressLicenseImage(heic)).rejects.toBeInstanceOf(AppError);
});
