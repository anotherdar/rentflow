import { Type } from '@sinclair/typebox';

const email = Type.String({
  pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$',
  maxLength: 254,
});

export const AgencyListItemSchema = Type.Object({
  id: Type.String(),
  slug: Type.String(),
  name: Type.String(),
  city: Type.String(),
  logoUrl: Type.String(),
});

export const AgencyProfileSchema = Type.Composite([
  AgencyListItemSchema,
  Type.Object({
    phone: Type.String(),
    email: Type.String(),
    address: Type.String(),
    hours: Type.String(),
  }),
]);

export const AgencyOfficeSchema = Type.Composite([
  AgencyProfileSchema,
  Type.Object({
    plan: Type.Union([
      Type.Literal('FREE'),
      Type.Literal('FLEET'),
      Type.Literal('PLUS'),
    ]),
    billingCycle: Type.Union([
      Type.Literal('MONTHLY'),
      Type.Literal('SEMIANNUAL'),
      Type.Literal('YEARLY'),
      Type.Null(),
    ]),
    planEndsAt: Type.Union([Type.String(), Type.Null()]),
    billingStatus: Type.Union([
      Type.Literal('CURRENT'),
      Type.Literal('GRACE'),
      Type.Literal('PAST_DUE'),
    ]),
    vehicleCount: Type.Integer({ minimum: 0 }),
    vehicleCap: Type.Integer({ minimum: 1 }),
    staffCount: Type.Integer({ minimum: 0 }),
    staffCap: Type.Integer({ minimum: 1 }),
    boostCount: Type.Integer({ minimum: 0 }),
    boostCap: Type.Integer({ minimum: 0 }),
    dealCount: Type.Integer({ minimum: 0 }),
    dealCap: Type.Integer({ minimum: 0 }),
    campaignCount: Type.Integer({ minimum: 0 }),
    campaignCap: Type.Integer({ minimum: 0 }),
  }),
]);

export const BillingCycleBodySchema = Type.Object(
  {
    billingCycle: Type.Union([
      Type.Literal('MONTHLY'),
      Type.Literal('SEMIANNUAL'),
      Type.Literal('YEARLY'),
    ]),
  },
  { additionalProperties: false },
);

export const RegisterAgencyBodySchema = Type.Object(
  {
    name: Type.String({ minLength: 1, maxLength: 120 }),
    slug: Type.Optional(Type.String({ minLength: 2, maxLength: 80 })),
    phone: Type.String({ minLength: 1, maxLength: 32 }),
    email,
    address: Type.String({ minLength: 1, maxLength: 200 }),
    city: Type.String({ minLength: 1, maxLength: 80 }),
    hours: Type.String({ minLength: 1, maxLength: 500 }),
    fullName: Type.String({ minLength: 1, maxLength: 200 }),
    loginEmail: email,
    password: Type.String({ minLength: 8, maxLength: 128 }),
    principalPhone: Type.Optional(Type.String({ minLength: 1, maxLength: 32 })),
    privacyAccepted: Type.Literal(true),
  },
  { additionalProperties: false },
);

export const UpdateAgencyBodySchema = Type.Object(
  {
    name: Type.Optional(Type.String({ minLength: 1, maxLength: 120 })),
    slug: Type.Optional(Type.String({ minLength: 2, maxLength: 80 })),
    phone: Type.Optional(Type.String({ minLength: 1, maxLength: 32 })),
    email: Type.Optional(email),
    address: Type.Optional(Type.String({ minLength: 1, maxLength: 200 })),
    city: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    hours: Type.Optional(Type.String({ minLength: 1, maxLength: 500 })),
  },
  { additionalProperties: false },
);

export const AgencySlugParamsSchema = Type.Object(
  {
    slug: Type.String({ minLength: 1, maxLength: 80 }),
  },
  { additionalProperties: false },
);
