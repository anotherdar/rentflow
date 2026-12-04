import { rentalTerms, type RentFlowDatabase } from '@rentflow/database';
import type { RentalTerms } from '@rentflow/shared';
import { eq } from 'drizzle-orm';
import { AppError, isCheckViolation } from '../../errors.js';

export const rentalTermsId = 'default';

const defaultBody =
  'Incluye kilometraje ilimitado, cobertura básica (deducible de $500) y asistencia en carretera para {{dates}}.\n\nDevuelve el vehículo con al menos 20% de batería para evitar un cargo de $25.';

function readBody(body: string): string {
  const trimmed = body.trim();
  if (!trimmed || trimmed.length > 10000) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Rental terms body is invalid');
  }
  return trimmed;
}

function toTerms(row: { body: string; updatedAt: string }): RentalTerms {
  return { body: row.body, updatedAt: row.updatedAt };
}

export async function getRentalTerms(
  db: RentFlowDatabase,
): Promise<RentalTerms> {
  const [row] = await db
    .select({ body: rentalTerms.body, updatedAt: rentalTerms.updatedAt })
    .from(rentalTerms)
    .where(eq(rentalTerms.id, rentalTermsId))
    .limit(1);
  if (row) return toTerms(row);

  const updatedAt = new Date().toISOString();
  await db.insert(rentalTerms).values({
    id: rentalTermsId,
    body: defaultBody,
    updatedAt,
  });
  return { body: defaultBody, updatedAt };
}

export async function updateRentalTerms(
  db: RentFlowDatabase,
  input: { body: string },
): Promise<RentalTerms> {
  const body = readBody(input.body);
  const updatedAt = new Date().toISOString();
  try {
    const [row] = await db
      .update(rentalTerms)
      .set({ body, updatedAt })
      .where(eq(rentalTerms.id, rentalTermsId))
      .returning({ body: rentalTerms.body, updatedAt: rentalTerms.updatedAt });
    if (row) return toTerms(row);

    await db.insert(rentalTerms).values({
      id: rentalTermsId,
      body,
      updatedAt,
    });
    return { body, updatedAt };
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isCheckViolation(error)) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'Rental terms body is invalid',
      );
    }
    throw error;
  }
}
