import type { UserRole } from '@rentflow/shared';

export type OwnerStaffCreate = {
  fullName: string;
  email: string;
  password: string;
  phone?: string | null;
};

export type OwnerUserFilter = {
  role?: UserRole;
  q?: string;
  page?: number;
  pageSize?: number;
};

export type OwnerAgencyFilter = {
  page?: number;
  pageSize?: number;
};
