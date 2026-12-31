import { Type } from '@sinclair/typebox';
import { pageQueryFields } from '../../pagination.js';
import {
  CurrencySchema,
  ReservationStatusSchema,
  UserRoleSchema,
} from '../../schemas.js';

const email = Type.String({
  pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$',
  maxLength: 254,
});

const phone = Type.Union([Type.String({ maxLength: 32 }), Type.Null()]);

export const AgencyStatusSchema = Type.Union([
  Type.Literal('ACTIVE'),
  Type.Literal('SUSPENDED'),
]);

const RevenueTotalsSchema = Type.Object({
  DOP: Type.Integer({ minimum: 0 }),
  USD: Type.Integer({ minimum: 0 }),
});

const VehicleStatusCountsSchema = Type.Object({
  AVAILABLE: Type.Integer({ minimum: 0 }),
  RENTED: Type.Integer({ minimum: 0 }),
  INSPECTION: Type.Integer({ minimum: 0 }),
  CLEANING: Type.Integer({ minimum: 0 }),
  MAINTENANCE: Type.Integer({ minimum: 0 }),
});

const ReservationStatusCountsSchema = Type.Object({
  PENDING: Type.Integer({ minimum: 0 }),
  APPROVED: Type.Integer({ minimum: 0 }),
  ACTIVE: Type.Integer({ minimum: 0 }),
  COMPLETED: Type.Integer({ minimum: 0 }),
  CANCELLED: Type.Integer({ minimum: 0 }),
});

const AgencyStatusCountsSchema = Type.Object({
  ACTIVE: Type.Integer({ minimum: 0 }),
  SUSPENDED: Type.Integer({ minimum: 0 }),
});

const UserRoleCountsSchema = Type.Object({
  OWNER: Type.Integer({ minimum: 0 }),
  CLIENT: Type.Integer({ minimum: 0 }),
  AGENCY: Type.Integer({ minimum: 0 }),
  STAFF: Type.Integer({ minimum: 0 }),
});

export const OwnerAgencyRowSchema = Type.Object({
  id: Type.String(),
  slug: Type.String(),
  name: Type.String(),
  city: Type.String(),
  status: AgencyStatusSchema,
  createdAt: Type.String(),
  staffCount: Type.Integer({ minimum: 0 }),
  vehicleCount: Type.Integer({ minimum: 0 }),
  vehiclesByStatus: VehicleStatusCountsSchema,
  reservationsByStatus: ReservationStatusCountsSchema,
  signedContractCount: Type.Integer({ minimum: 0 }),
  clientCount: Type.Integer({ minimum: 0 }),
  revenue: RevenueTotalsSchema,
});

export const OwnerAgencyStaffSchema = Type.Object({
  id: Type.String(),
  fullName: Type.String(),
  email: Type.String(),
  suspendedAt: Type.Union([Type.String(), Type.Null()]),
});

export const OwnerAgencyDetailSchema = Type.Composite([
  OwnerAgencyRowSchema,
  Type.Object({
    phone: Type.String(),
    email: Type.String(),
    address: Type.String(),
    hours: Type.String(),
    logoUrl: Type.String(),
    staff: Type.Array(OwnerAgencyStaffSchema),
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
    vehicleCap: Type.Union([Type.Integer(), Type.Null()]),
  }),
]);

export const RecordPaymentBodySchema = Type.Object(
  {
    amountCents: Type.Integer({ minimum: 1 }),
    kind: Type.Union([
      Type.Literal('PLAN'),
      Type.Literal('BOOST'),
      Type.Literal('CAMPAIGN'),
      Type.Literal('LATE_FEE'),
    ]),
    paidAt: Type.String({ minLength: 1 }),
  },
  { additionalProperties: false },
);

export const SetPlanBodySchema = Type.Object(
  {
    plan: Type.Union([
      Type.Literal('FREE'),
      Type.Literal('FLEET'),
      Type.Literal('PLUS'),
    ]),
    vehicleCap: Type.Optional(Type.Union([Type.Integer(), Type.Null()])),
  },
  { additionalProperties: false },
);

export const DateRangeBodySchema = Type.Object(
  {
    startsAt: Type.String({ minLength: 10, maxLength: 10 }),
    endsAt: Type.String({ minLength: 10, maxLength: 10 }),
  },
  { additionalProperties: false },
);

export const PaymentSchema = Type.Object({
  id: Type.String(),
  agencyId: Type.String(),
  amountCents: Type.Integer(),
  currency: Type.Literal('DOP'),
  kind: Type.Union([
    Type.Literal('PLAN'),
    Type.Literal('BOOST'),
    Type.Literal('CAMPAIGN'),
    Type.Literal('LATE_FEE'),
  ]),
  paidAt: Type.String(),
  usedAt: Type.Union([Type.String(), Type.Null()]),
  recordedBy: Type.String(),
  createdAt: Type.String(),
});

export const BoostSchema = Type.Object({
  id: Type.String(),
  agencyId: Type.String(),
  vehicleId: Type.String(),
  paymentId: Type.String(),
  startsAt: Type.String(),
  endsAt: Type.String(),
  createdAt: Type.String(),
});

export const CampaignSchema = Type.Object({
  id: Type.String(),
  agencyId: Type.String(),
  paymentId: Type.String(),
  startsAt: Type.String(),
  endsAt: Type.String(),
  createdAt: Type.String(),
});

export const OwnerUserSchema = Type.Object({
  id: Type.String(),
  fullName: Type.String(),
  email: Type.String(),
  role: UserRoleSchema,
  phone: Type.Union([Type.String(), Type.Null()]),
  agencyId: Type.Union([Type.String(), Type.Null()]),
  suspendedAt: Type.Union([Type.String(), Type.Null()]),
  lockedUntil: Type.Union([Type.String(), Type.Null()]),
  createdAt: Type.String(),
});

export const OwnerUserReservationSchema = Type.Object({
  id: Type.String(),
  agencyId: Type.String(),
  agencyName: Type.String(),
  vehicleId: Type.String(),
  status: ReservationStatusSchema,
  startDate: Type.String(),
  endDate: Type.String(),
  currency: CurrencySchema,
  totalCost: Type.Integer(),
});

export const OwnerUserDetailSchema = Type.Composite([
  OwnerUserSchema,
  Type.Object({
    reservations: Type.Array(OwnerUserReservationSchema),
  }),
]);

export const OwnerReportSchema = Type.Object({
  agencies: AgencyStatusCountsSchema,
  usersByRole: UserRoleCountsSchema,
  vehiclesByStatus: VehicleStatusCountsSchema,
  reservationsByStatus: ReservationStatusCountsSchema,
  signedContractCount: Type.Integer({ minimum: 0 }),
  revenue: RevenueTotalsSchema,
  monthlyRevenue: Type.Array(
    Type.Object({
      month: Type.String(),
      DOP: Type.Integer({ minimum: 0 }),
      USD: Type.Integer({ minimum: 0 }),
    }),
  ),
});

export const OwnerUserListQuerySchema = Type.Object(
  {
    ...pageQueryFields,
    role: Type.Optional(UserRoleSchema),
    q: Type.Optional(Type.String({ maxLength: 200 })),
  },
  { additionalProperties: false },
);

export const OwnerAgencyListQuerySchema = Type.Object(pageQueryFields, {
  additionalProperties: false,
});

export const CreateOwnerStaffBodySchema = Type.Object(
  {
    fullName: Type.String({ minLength: 1, maxLength: 200 }),
    email,
    password: Type.String({ minLength: 8, maxLength: 128 }),
    phone: Type.Optional(phone),
    role: Type.Optional(UserRoleSchema),
    agencyId: Type.Optional(Type.Union([Type.String(), Type.Null()])),
  },
  { additionalProperties: false },
);
