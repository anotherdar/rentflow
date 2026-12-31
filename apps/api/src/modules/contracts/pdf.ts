import type { Currency } from '@rentflow/shared';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export type ContractPdfInput = {
  contractId: string;
  customerName: string;
  customerEmail: string;
  vehicleLabel: string;
  licensePlate: string;
  startDate: string;
  endDate: string;
  totalCost: number;
  currency: Currency;
  signedAt: string;
  signature: Uint8Array;
  signatureMime: 'image/png' | 'image/jpeg';
  agencyName: string;
};

function pdfText(value: string): string {
  return value.replace(/[^\x20-\x7E]/g, '?');
}

export async function renderContractPdf(
  input: ContractPdfInput,
): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  const page = document.addPage([612, 792]);
  const regular = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.07, 0.07, 0.07);

  const draw = (text: string, y: number, size = 12, emphasized = false) => {
    page.drawText(pdfText(text), {
      x: 50,
      y,
      size,
      font: emphasized ? bold : regular,
      color: ink,
    });
  };

  draw(`${input.agencyName} rental contract`, 740, 20, true);
  draw(`Contract ${input.contractId}`, 700);
  draw(`Customer: ${input.customerName}`, 670);
  draw(`Email: ${input.customerEmail}`, 650);
  draw(`Vehicle: ${input.vehicleLabel}`, 630);
  draw(`Plate: ${input.licensePlate}`, 610);
  draw(`Period: ${input.startDate} to ${input.endDate}`, 590);
  draw(`Total: ${(input.totalCost / 100).toFixed(2)} ${input.currency}`, 570);
  draw(`Signed at: ${input.signedAt}`, 550);
  draw('Customer signature', 510, 12, true);

  const image =
    input.signatureMime === 'image/png'
      ? await document.embedPng(input.signature)
      : await document.embedJpg(input.signature);
  const scaled = image.scale(1);
  const width = Math.min(scaled.width, 220);
  const height = Math.min(scaled.height, 90);
  page.drawImage(image, { x: 50, y: 400, width, height });

  return document.save();
}
