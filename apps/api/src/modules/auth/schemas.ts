import { Type } from '@sinclair/typebox';
import { PublicUserSchema } from '../../schemas.js';

export const RegisterBodySchema = Type.Object(
  {
    fullName: Type.String({ minLength: 1, maxLength: 200 }),
    email: Type.String({
      pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$',
      maxLength: 254,
    }),
    password: Type.String({ minLength: 8, maxLength: 128 }),
    phone: Type.Optional(Type.String({ minLength: 1, maxLength: 32 })),
    privacyAccepted: Type.Literal(true),
  },
  { additionalProperties: false },
);

export const LoginBodySchema = Type.Object(
  {
    email: Type.String({
      pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$',
      maxLength: 254,
    }),
    password: Type.String({ minLength: 1, maxLength: 128 }),
  },
  { additionalProperties: false },
);

export const AuthResponseSchema = Type.Object({
  accessToken: Type.String(),
  user: PublicUserSchema,
});

export const UpdateProfileBodySchema = Type.Object(
  {
    fullName: Type.String({ minLength: 1, maxLength: 200 }),
  },
  { additionalProperties: false },
);

export const ChangePasswordResponseSchema = Type.Object({
  accessToken: Type.String(),
});

export const ChangePasswordBodySchema = Type.Object(
  {
    currentPassword: Type.String({ minLength: 1, maxLength: 128 }),
    newPassword: Type.String({ minLength: 8, maxLength: 128 }),
  },
  { additionalProperties: false },
);
