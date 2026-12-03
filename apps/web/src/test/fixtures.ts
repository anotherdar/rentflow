import type {
  Contract,
  ContractSummary,
  PublicUser,
  Reservation,
  Vehicle,
} from '@rentflow/shared';

export const admin: PublicUser = {
  id: 'admin-1',
  fullName: 'Elena Vance',
  email: 'admin@rentflow.local',
  role: 'ADMIN',
  phone: null,
  documentUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

export const client: PublicUser = {
  id: 'client-1',
  fullName: 'Jordan Cole',
  email: 'jordan@rentflow.local',
  role: 'CLIENT',
  phone: '555-0100',
  documentUrl: null,
  createdAt: '2026-01-02T00:00:00.000Z',
};

export const corolla: Vehicle = {
  id: 'vehicle-1',
  licensePlate: 'ABC123',
  brand: 'Toyota',
  model: 'Corolla',
  year: 2024,
  dailyRate: 4500,
  currency: 'USD',
  status: 'AVAILABLE',
  categoryId: 'category-sedan',
  imageUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

export const transit: Vehicle = {
  id: 'vehicle-2',
  licensePlate: 'MAIN01',
  brand: 'Ford',
  model: 'Transit',
  year: 2022,
  dailyRate: 8000,
  currency: 'DOP',
  status: 'MAINTENANCE',
  categoryId: 'category-suv',
  imageUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

export const pendingReservation: Reservation = {
  id: 'reservation-pending',
  userId: client.id,
  vehicleId: corolla.id,
  startDate: '2026-12-06',
  endDate: '2026-12-08',
  totalCost: 9000,
  currency: 'USD',
  status: 'PENDING',
  createdAt: '2026-12-01T00:00:00.000Z',
  vehicle: {
    licensePlate: corolla.licensePlate,
    brand: corolla.brand,
    model: corolla.model,
    dailyRate: corolla.dailyRate,
  },
};

export const contractSummary: ContractSummary = {
  id: 'contract-1',
  reservationId: 'reservation-approved',
  pdfUrl: '/api/v1/contracts/contract-1/pdf',
  signedAt: '2026-12-02T00:00:00.000Z',
};

export const approvedReservation: Reservation = {
  ...pendingReservation,
  id: 'reservation-approved',
  status: 'APPROVED',
};

const png =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

export const contract: Contract = {
  ...contractSummary,
  driverLicenseBase64: png,
  signatureBase64: png,
};
