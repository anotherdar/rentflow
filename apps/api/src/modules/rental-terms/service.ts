import { randomUUID } from 'node:crypto';
import { rentalTerms, type RentFlowDatabase } from '@rentflow/database';
import type { RentalTerms } from '@rentflow/shared';
import { eq } from 'drizzle-orm';
import { AppError, isCheckViolation } from '../../errors.js';
import { defaultRentalTermsBody } from '../agencies/service.js';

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
  agencyId: string,
): Promise<RentalTerms> {
  const [row] = await db
    .select({ body: rentalTerms.body, updatedAt: rentalTerms.updatedAt })
    .from(rentalTerms)
    .where(eq(rentalTerms.agencyId, agencyId))
    .limit(1);
  if (row) return toTerms(row);

  const updatedAt = new Date().toISOString();
  await db.insert(rentalTerms).values({
    id: randomUUID(),
    agencyId,
    body: defaultRentalTermsBody,
    updatedAt,
  });
  return { body: defaultRentalTermsBody, updatedAt };
}

export async function updateRentalTerms(
  db: RentFlowDatabase,
  agencyId: string,
  input: { body: string },
): Promise<RentalTerms> {
  const body = readBody(input.body);
  const updatedAt = new Date().toISOString();
  try {
    const [row] = await db
      .update(rentalTerms)
      .set({ body, updatedAt })
      .where(eq(rentalTerms.agencyId, agencyId))
      .returning({ body: rentalTerms.body, updatedAt: rentalTerms.updatedAt });
    if (row) return toTerms(row);

    await db.insert(rentalTerms).values({
      id: randomUUID(),
      agencyId,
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
