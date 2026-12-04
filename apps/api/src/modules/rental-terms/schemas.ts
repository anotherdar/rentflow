import { Type } from '@sinclair/typebox';

export const RentalTermsSchema = Type.Object(
  {
    body: Type.String({ minLength: 1, maxLength: 10000 }),
    updatedAt: Type.String({ minLength: 1 }),
  },
  { additionalProperties: false },
);

export const UpdateRentalTermsBodySchema = Type.Object(
  {
    body: Type.String({ minLength: 1, maxLength: 10000 }),
  },
  { additionalProperties: false },
);
