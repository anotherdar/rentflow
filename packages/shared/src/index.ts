export { healthStatus } from './health.js';
export type { HealthStatus } from './health.js';
export {
  blockingReservationStatuses,
  currencies,
  reservationStatuses,
  userRoles,
  vehicleCategoryStatuses,
  vehicleStatuses,
} from './domain.js';
export type {
  Currency,
  ReservationStatus,
  UserRole,
  VehicleCategoryStatus,
  VehicleStatus,
} from './domain.js';
export {
  calculateTotalCost,
  parseIsoDate,
  utcToday,
  validateReservationDates,
} from './rental.js';
export type { ReservationDateValidation } from './rental.js';
export type {
  ApiErrorBody,
  AuthResult,
  Contract,
  ContractSummary,
  PublicUser,
  Reservation,
  ReservationVehicle,
  Vehicle,
  VehicleCategory,
} from './models.js';

export const packageName = '@rentflow/shared' as const;
