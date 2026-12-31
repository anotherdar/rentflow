export { healthStatus } from './health.js';
export type { HealthStatus } from './health.js';
export {
  addUtcDays,
  agencyPlans,
  billingCycles,
  billingStatusFor,
  billingStatuses,
  dateInRange,
  datesOverlap,
  dealDailyRate,
  paymentKinds,
  periodEndInclusive,
  planCaps,
  vehicleCapFor,
} from './billing.js';
export type {
  AgencyPlan,
  BillingCycle,
  BillingStatus,
  PaymentKind,
} from './billing.js';
export {
  agencySlugPattern,
  agencyStatuses,
  blockingReservationStatuses,
  currencies,
  isAgencyOffice,
  isAgencySlug,
  isOfficeRole,
  isOwnerPanel,
  officeRoles,
  reservationStatuses,
  slugFromAgencyName,
  userRoles,
  vehicleCategoryStatuses,
  vehicleStatuses,
} from './domain.js';
export type {
  AgencyStatus,
  Currency,
  OfficeRole,
  ReservationStatus,
  UserRole,
  VehicleCategoryStatus,
  VehicleStatus,
} from './domain.js';
export { defaultPage, defaultPageSize, maxPageSize } from './models.js';
export {
  calculateTotalCost,
  parseIsoDate,
  utcToday,
  validateReservationDates,
} from './rental.js';
export type { ReservationDateValidation } from './rental.js';
export type {
  ApiErrorBody,
  AgencyCampaign,
  AgencyListItem,
  AgencyOffice,
  AgencyPayment,
  AgencyProfile,
  AuthResult,
  MonthlyRevenuePoint,
  OwnerAgencyDetail,
  OwnerAgencyRow,
  OwnerAgencyStaff,
  OwnerReport,
  OwnerUser,
  OwnerUserDetail,
  OwnerUserReservation,
  RevenueTotals,
  StatusCounts,
  Contract,
  ContractSummary,
  ActiveVehicleCategory,
  Page,
  PublicUser,
  RentalTerms,
  Reservation,
  ReservationVehicle,
  Vehicle,
  VehicleBoost,
  VehicleCatalogItem,
  VehicleCategory,
  VehicleDeal,
} from './models.js';

export const packageName = '@rentflow/shared' as const;
