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
  },
  { additionalProperties: false },
);

export { VehicleSchema };
