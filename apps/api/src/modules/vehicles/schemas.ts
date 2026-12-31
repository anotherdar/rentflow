import { Type } from '@sinclair/typebox';
import {
  CurrencySchema,
  VehicleSchema,
  VehicleStatusSchema,
} from '../../schemas.js';

const vehicleFields = {
  licensePlate: Type.String({ minLength: 1, maxLength: 32 }),
  brand: Type.String({ minLength: 1, maxLength: 80 }),
  model: Type.String({ minLength: 1, maxLength: 80 }),
  year: Type.Integer({ minimum: 1980, maximum: 2100 }),
  dailyRate: Type.Integer({
    minimum: 1,
    description: 'Daily rate in cents',
  }),
  currency: CurrencySchema,
  status: VehicleStatusSchema,
  categoryId: Type.String({ minLength: 1 }),
  imageUrl: Type.Union([Type.String({ maxLength: 500 }), Type.Null()]),
};

export const CreateVehicleBodySchema = Type.Object(
  {
    ...vehicleFields,
    status: Type.Optional(VehicleStatusSchema),
    imageUrl: Type.Optional(vehicleFields.imageUrl),
  },
  { additionalProperties: false },
);

export const UpdateVehicleBodySchema = Type.Object(
  {
    licensePlate: Type.Optional(vehicleFields.licensePlate),
    brand: Type.Optional(vehicleFields.brand),
    model: Type.Optional(vehicleFields.model),
    year: Type.Optional(vehicleFields.year),
    dailyRate: Type.Optional(vehicleFields.dailyRate),
    currency: Type.Optional(vehicleFields.currency),
    status: Type.Optional(VehicleStatusSchema),
    categoryId: Type.Optional(vehicleFields.categoryId),
    imageUrl: Type.Optional(vehicleFields.imageUrl),
  },
  { additionalProperties: false },
);

export const VehicleListQuerySchema = Type.Object(
  {
    status: Type.Optional(VehicleStatusSchema),
    page: Type.Optional(Type.String({ pattern: '^[1-9]\\d*$' })),
    pageSize: Type.Optional(
      Type.String({ pattern: '^(?:[1-9]|[1-9]\\d|100)$' }),
    ),
  },
  { additionalProperties: false },
);

export const VehicleCatalogQuerySchema = Type.Object(
  {
    q: Type.Optional(Type.String({ maxLength: 80 })),
    categoryId: Type.Optional(Type.String({ minLength: 1 })),
    category: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    agencyId: Type.Optional(Type.String({ minLength: 1 })),
    agencySlug: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    page: Type.Optional(Type.String({ pattern: '^[1-9]\\d*$' })),
    pageSize: Type.Optional(
      Type.String({ pattern: '^(?:[1-9]|[1-9]\\d|100)$' }),
    ),
  },
  { additionalProperties: false },
);

export const VehicleCatalogPageSchema = Type.Object({
  items: Type.Array(
    Type.Composite([
      VehicleSchema,
      Type.Object({
        categoryName: Type.String(),
        agencySlug: Type.String(),
        agencyName: Type.String(),
        agencyLogoUrl: Type.String(),
        dealDailyRate: Type.Optional(Type.Union([Type.Integer(), Type.Null()])),
        dealStartsAt: Type.Optional(Type.Union([Type.String(), Type.Null()])),
        dealEndsAt: Type.Optional(Type.Union([Type.String(), Type.Null()])),
      }),
    ]),
  ),
  page: Type.Integer({ minimum: 1 }),
  pageSize: Type.Integer({ minimum: 1, maximum: 100 }),
  total: Type.Integer({ minimum: 0 }),
});

export const PublicVehicleSchema = Type.Object({
  id: Type.String(),
  brand: Type.String(),
  model: Type.String(),
  year: Type.Integer(),
  imageUrl: Type.Union([Type.String(), Type.Null()]),
  agencyId: Type.String(),
  agencySlug: Type.String(),
  agencyName: Type.String(),
});

export { VehicleSchema };
