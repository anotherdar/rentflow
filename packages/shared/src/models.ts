import type {
  AgencyPlan,
  BillingCycle,
  BillingStatus,
  PaymentKind,
} from './billing.js';
import type {
  AgencyStatus,
  Currency,
  ReservationStatus,
  UserRole,
  VehicleCategoryStatus,
  VehicleStatus,
} from './domain.js';

export type PublicUser = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  agencyId: string | null;
  phone: string | null;
  documentUrl: string | null;
  createdAt: string;
};

export type AuthResult = {
  accessToken: string;
  user: PublicUser;
};

export type AgencyListItem = {
  id: string;
  slug: string;
  name: string;
  city: string;
  logoUrl: string;
};

export type AgencyProfile = AgencyListItem & {
  phone: string;
  email: string;
  address: string;
  hours: string;
};

export type AgencyOffice = AgencyProfile & {
  plan: AgencyPlan;
  billingCycle: BillingCycle | null;
  planEndsAt: string | null;
  billingStatus: BillingStatus;
  vehicleCount: number;
  vehicleCap: number;
  staffCount: number;
  staffCap: number;
  boostCount: number;
  boostCap: number;
  dealCount: number;
  dealCap: number;
  campaignCount: number;
  campaignCap: number;
};

export type VehicleCategory = {
  id: string;
  name: string;
  description: string;
  status: VehicleCategoryStatus;
  vehicleCount: number;
  createdAt: string;
};

export type Vehicle = {
  id: string;
  agencyId: string;
  licensePlate: string;
  brand: string;
  model: string;
  year: number;
  dailyRate: number;
  currency: Currency;
  status: VehicleStatus;
  categoryId: string;
  imageUrl: string | null;
  createdAt: string;
  dealDailyRate?: number | null;
  dealStartsAt?: string | null;
  dealEndsAt?: string | null;
};

export type VehicleCatalogItem = Vehicle & {
  categoryName: string;
  agencySlug: string;
  agencyName: string;
  agencyLogoUrl: string;
};

export type Page<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
};

export const defaultPage = 1;
export const defaultPageSize = 20;
export const maxPageSize = 100;

export type ActiveVehicleCategory = {
  id: string;
  name: string;
};

export type ReservationVehicle = {
  licensePlate: string;
  brand: string;
  model: string;
  dailyRate: number;
};

export type Reservation = {
  id: string;
  agencyId: string;
  userId: string;
  vehicleId: string;
  startDate: string;
  endDate: string;
  totalCost: number;
  currency: Currency;
  status: ReservationStatus;
  createdAt: string;
  vehicle: ReservationVehicle;
};

export type ContractSummary = {
  id: string;
  reservationId: string;
  pdfUrl: string;
  signedAt: string;
};

export type Contract = ContractSummary;

export type RentalTerms = {
  body: string;
  updatedAt: string;
};

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export type RevenueTotals = Record<Currency, number>;

export type MonthlyRevenuePoint = {
  month: string;
  DOP: number;
  USD: number;
};

export type StatusCounts<T extends string> = Record<T, number>;

export type OwnerAgencyRow = {
  id: string;
  slug: string;
  name: string;
  city: string;
  status: AgencyStatus;
  createdAt: string;
  staffCount: number;
  vehicleCount: number;
  vehiclesByStatus: StatusCounts<VehicleStatus>;
  reservationsByStatus: StatusCounts<ReservationStatus>;
  signedContractCount: number;
  clientCount: number;
  revenue: RevenueTotals;
};

export type OwnerAgencyStaff = {
  id: string;
  fullName: string;
  email: string;
  suspendedAt: string | null;
};

export type OwnerAgencyDetail = OwnerAgencyRow & {
  phone: string;
  email: string;
  address: string;
  hours: string;
  logoUrl: string;
  staff: OwnerAgencyStaff[];
  plan: AgencyPlan;
  billingCycle: BillingCycle | null;
  planEndsAt: string | null;
  billingStatus: BillingStatus;
  vehicleCap: number | null;
};

export type AgencyPayment = {
  id: string;
  agencyId: string;
  amountCents: number;
  currency: 'DOP';
  kind: PaymentKind;
  paidAt: string;
  usedAt: string | null;
  recordedBy: string;
  createdAt: string;
};

export type VehicleBoost = {
  id: string;
  agencyId: string;
  vehicleId: string;
  paymentId: string;
  startsAt: string;
  endsAt: string;
  createdAt: string;
};

export type VehicleDeal = {
  id: string;
  agencyId: string;
  vehicleId: string;
  percentOff: number;
  startsAt: string;
  endsAt: string;
  createdAt: string;
};

export type AgencyCampaign = {
  id: string;
  agencyId: string;
  paymentId: string;
  startsAt: string;
  endsAt: string;
  createdAt: string;
};

export type OwnerUser = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  phone: string | null;
  agencyId: string | null;
  suspendedAt: string | null;
  lockedUntil: string | null;
  createdAt: string;
};

export type OwnerUserReservation = {
  id: string;
  agencyId: string;
  agencyName: string;
  vehicleId: string;
  status: ReservationStatus;
  startDate: string;
  endDate: string;
  currency: Currency;
  totalCost: number;
};

export type OwnerUserDetail = OwnerUser & {
  reservations: OwnerUserReservation[];
};

export type OwnerReport = {
  agencies: StatusCounts<AgencyStatus>;
  usersByRole: StatusCounts<UserRole>;
  vehiclesByStatus: StatusCounts<VehicleStatus>;
  reservationsByStatus: StatusCounts<ReservationStatus>;
  signedContractCount: number;
  revenue: RevenueTotals;
  monthlyRevenue: MonthlyRevenuePoint[];
};
