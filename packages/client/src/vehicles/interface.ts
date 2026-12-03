import type { Vehicle } from '@rentflow/shared';

export type VehicleWrite = Pick<
  Vehicle,
  | 'licensePlate'
  | 'brand'
  | 'model'
  | 'year'
  | 'dailyRate'
  | 'currency'
  | 'status'
  | 'categoryId'
  | 'imageUrl'
>;

export type VehicleCreate = Omit<VehicleWrite, 'imageUrl'> & {
  imageUrl?: string | null;
};
