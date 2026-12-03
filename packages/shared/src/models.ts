import type {
  ReservationStatus,
  UserRole,
  VehicleCategory,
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

export type Vehicle = {
  id: string;
  licensePlate: string;
  brand: string;
  model: string;
  year: number;
  dailyRate: number;
  status: VehicleStatus;
  category: VehicleCategory;
  imageUrl: string | null;
  createdAt: string;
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

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};
