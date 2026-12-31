import { Type } from '@sinclair/typebox';

export const UserRoleSchema = Type.Union([
  Type.Literal('OWNER'),
  Type.Literal('CLIENT'),
  Type.Literal('AGENCY'),
  Type.Literal('STAFF'),
]);

export const CurrencySchema = Type.Union([
  Type.Literal('DOP'),
  Type.Literal('USD'),
]);

export const VehicleStatusSchema = Type.Union([
  Type.Literal('AVAILABLE'),
  Type.Literal('RENTED'),
  Type.Literal('INSPECTION'),
  Type.Literal('CLEANING'),
  Type.Literal('MAINTENANCE'),
]);

export const ReservationStatusSchema = Type.Union([
  Type.Literal('PENDING'),
  Type.Literal('APPROVED'),
  Type.Literal('ACTIVE'),
  Type.Literal('COMPLETED'),
  Type.Literal('CANCELLED'),
]);

export const IsoDateSchema = Type.String({
  pattern: '^\\d{4}-\\d{2}-\\d{2}$',
  description: 'UTC calendar date in YYYY-MM-DD format',
});

export const IdParamsSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
  },
  { additionalProperties: false },
);

export const PublicUserSchema = Type.Object({
  id: Type.String(),
  fullName: Type.String(),
  email: Type.String(),
  role: UserRoleSchema,
  agencyId: Type.Union([Type.String(), Type.Null()]),
  phone: Type.Union([Type.String(), Type.Null()]),
  documentUrl: Type.Union([Type.String(), Type.Null()]),
  createdAt: Type.String(),
});

export const VehicleSchema = Type.Object({
  id: Type.String(),
  agencyId: Type.String(),
  licensePlate: Type.String(),
  brand: Type.String(),
  model: Type.String(),
  year: Type.Integer(),
  dailyRate: Type.Integer({ description: 'Daily rate in cents' }),
  currency: CurrencySchema,
  status: VehicleStatusSchema,
  categoryId: Type.String(),
  imageUrl: Type.Union([Type.String(), Type.Null()]),
  createdAt: Type.String(),
  dealDailyRate: Type.Optional(Type.Union([Type.Integer(), Type.Null()])),
  dealStartsAt: Type.Optional(Type.Union([Type.String(), Type.Null()])),
  dealEndsAt: Type.Optional(Type.Union([Type.String(), Type.Null()])),
});

export const ReservationSchema = Type.Object({
  id: Type.String(),
  agencyId: Type.String(),
  userId: Type.String(),
  vehicleId: Type.String(),
  startDate: Type.String(),
  endDate: Type.String(),
  totalCost: Type.Integer({
    description: 'Server-calculated total in cents',
  }),
  currency: CurrencySchema,
  status: ReservationStatusSchema,
  createdAt: Type.String(),
  vehicle: Type.Object({
    licensePlate: Type.String(),
    brand: Type.String(),
    model: Type.String(),
    dailyRate: Type.Integer(),
  }),
});

export const ContractSummarySchema = Type.Object({
  id: Type.String(),
  reservationId: Type.String(),
  pdfUrl: Type.String(),
  signedAt: Type.String(),
});
