import { Type } from '@sinclair/typebox';
import {
  IsoDateSchema,
  ReservationSchema,
  ReservationStatusSchema,
} from '../../schemas.js';

export const CreateReservationBodySchema = Type.Object(
  {
    vehicleId: Type.String({ minLength: 1 }),
    startDate: IsoDateSchema,
    endDate: IsoDateSchema,
  },
  { additionalProperties: false },
);

export const ReservationListQuerySchema = Type.Object(
  {
    status: Type.Optional(ReservationStatusSchema),
    userId: Type.Optional(Type.String({ minLength: 1 })),
    page: Type.Optional(Type.String({ pattern: '^[1-9]\\d*$' })),
    pageSize: Type.Optional(
      Type.String({ pattern: '^(?:[1-9]|[1-9]\\d|100)$' }),
    ),
  },
  { additionalProperties: false },
);

export const ReservationStatusBodySchema = Type.Object(
  {
    status: Type.Union([
      Type.Literal('ACTIVE'),
      Type.Literal('COMPLETED'),
      Type.Literal('CANCELLED'),
    ]),
  },
  { additionalProperties: false },
);

export { ReservationSchema };
