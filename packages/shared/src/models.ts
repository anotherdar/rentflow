import type {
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
  phone: string | null;
  documentUrl: string | null;
  createdAt: string;
};

export type AuthResult = {
  accessToken: string;
  user: PublicUser;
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
};

export type VehicleCatalogItem = Vehicle & {
  categoryName: string;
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

export type Contract = ContractSummary & {
  driverLicenseBase64: string;
  signatureBase64: string;
};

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
