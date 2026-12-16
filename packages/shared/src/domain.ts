export const userRoles = ['CLIENT', 'ADMIN'] as const;
export type UserRole = (typeof userRoles)[number];

export const currencies = ['DOP', 'USD'] as const;
export type Currency = (typeof currencies)[number];

export const vehicleStatuses = [
  'AVAILABLE',
  'RENTED',
  'INSPECTION',
  'CLEANING',
  'MAINTENANCE',
] as const;
export type VehicleStatus = (typeof vehicleStatuses)[number];

export const vehicleCategoryStatuses = ['ACTIVE', 'INACTIVE'] as const;
export type VehicleCategoryStatus = (typeof vehicleCategoryStatuses)[number];

export const reservationStatuses = [
  'PENDING',
  'APPROVED',
  'ACTIVE',
  'COMPLETED',
  'CANCELLED',
] as const;
export type ReservationStatus = (typeof reservationStatuses)[number];

export const blockingReservationStatuses = [
  'PENDING',
  'APPROVED',
  'ACTIVE',
] as const satisfies readonly ReservationStatus[];
