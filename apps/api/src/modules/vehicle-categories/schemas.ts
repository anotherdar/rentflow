import { Type } from '@sinclair/typebox';

export const VehicleCategoryStatusSchema = Type.Union([
  Type.Literal('ACTIVE'),
  Type.Literal('INACTIVE'),
]);

export const VehicleCategorySchema = Type.Object({
  id: Type.String(),
  name: Type.String(),
  description: Type.String(),
  status: VehicleCategoryStatusSchema,
  vehicleCount: Type.Integer({ minimum: 0 }),
  createdAt: Type.String(),
});

export const CreateVehicleCategoryBodySchema = Type.Object(
  {
    name: Type.String({ minLength: 1, maxLength: 80 }),
    description: Type.Optional(Type.String({ maxLength: 240 })),
    status: Type.Optional(VehicleCategoryStatusSchema),
  },
  { additionalProperties: false },
);

export const ActiveVehicleCategorySchema = Type.Object({
  id: Type.String(),
  name: Type.String(),
});

export const UpdateVehicleCategoryBodySchema = Type.Object(
  {
    name: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
    description: Type.Optional(Type.String({ maxLength: 240 })),
    status: Type.Optional(VehicleCategoryStatusSchema),
  },
  { additionalProperties: false },
);
