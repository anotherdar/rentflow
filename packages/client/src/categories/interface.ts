import type { VehicleCategoryStatus } from '@rentflow/shared';

export type CategoryWrite = {
  name: string;
  description: string;
  status: VehicleCategoryStatus;
};

export type CategorySave = CategoryWrite & { id: string | null };
