export const userRoles = ['CLIENT', 'ADMIN'] as const;
export type UserRole = (typeof userRoles)[number];

export const vehicleStatuses = ['AVAILABLE', 'RENTED', 'MAINTENANCE'] as const;
export type VehicleStatus = (typeof vehicleStatuses)[number];

export const vehicleCategories = ['SEDAN', 'SUV', 'COMPACT'] as const;
export type VehicleCategory = (typeof vehicleCategories)[number];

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
