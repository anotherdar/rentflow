import { Type } from '@sinclair/typebox';
import { UserRoleSchema } from '../../schemas.js';

const email = Type.String({
  pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$',
  maxLength: 254,
});

const phone = Type.Union([Type.String({ maxLength: 32 }), Type.Null()]);

export const CreateUserBodySchema = Type.Object(
  {
    fullName: Type.String({ minLength: 1, maxLength: 200 }),
    email,
    password: Type.String({ minLength: 8, maxLength: 128 }),
    phone: Type.Optional(phone),
    role: Type.Optional(UserRoleSchema),
  },
  { additionalProperties: false },
);

export const UpdateUserBodySchema = Type.Object(
  {
    fullName: Type.Optional(Type.String({ minLength: 1, maxLength: 200 })),
    email: Type.Optional(email),
    password: Type.Optional(Type.String({ minLength: 8, maxLength: 128 })),
    phone: Type.Optional(phone),
    role: Type.Optional(UserRoleSchema),
  },
  { additionalProperties: false },
);
