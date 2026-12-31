import type {
  ContractSummary,
  PublicUser,
  Reservation,
  Vehicle,
} from '@rentflow/shared';

export const admin: PublicUser = {
  id: 'admin-1',
  fullName: 'Elena Vance',
  email: 'admin@rentflow.local',
  role: 'AGENCY',
  agencyId: 'agency-1',
  phone: null,
  documentUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

export const staff: PublicUser = {
  id: 'staff-1',
  fullName: 'Alex Mercer',
  email: 'alex@rentflow.local',
  role: 'STAFF',
  agencyId: 'agency-1',
  phone: '4155550194',
  documentUrl: null,
  createdAt: '2026-11-18T00:00:00.000Z',
};

export const owner: PublicUser = {
  id: 'owner-1',
  fullName: 'Riley Chen',
  email: 'owner@rentflow.local',
  role: 'OWNER',
  agencyId: null,
  phone: null,
  documentUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

export const ownerStaff: PublicUser = {
  id: 'owner-staff-1',
  fullName: 'Sam Rivera',
  email: 'owner.staff@rentflow.local',
  role: 'STAFF',
  agencyId: null,
  phone: null,
  documentUrl: null,
  createdAt: '2026-01-03T00:00:00.000Z',
};

export const client: PublicUser = {
  id: 'client-1',
  fullName: 'Jordan Cole',
  email: 'jordan@rentflow.local',
  role: 'CLIENT',
  agencyId: null,
  phone: '555-0100',
  documentUrl: null,
  createdAt: '2026-01-02T00:00:00.000Z',
};

export const agency = {
  id: 'agency-1',
  slug: 'rentflow',
  name: 'RentFlow',
  city: 'Santo Domingo',
  logoUrl: '',
  phone: '809-555-0100',
  email: 'office@rentflow.local',
  address: 'Calle 1',
  hours: 'Lun–Sáb 8:00–18:00',
};

export const officeAgency = {
  id: 'agency-1',
  slug: 'rentflow',
  name: 'RentFlow',
  city: 'Santo Domingo',
  logoUrl: '',
  phone: '809-555-0100',
  email: 'office@rentflow.local',
  address: 'Calle 1',
  hours: 'Lun–Sáb 8:00–18:00',
  plan: 'FLEET' as const,
  billingCycle: 'MONTHLY' as const,
  planEndsAt: '2099-12-31',
  billingStatus: 'CURRENT' as const,
  vehicleCount: 2,
  vehicleCap: 25,
  staffCount: 2,
  staffCap: 4,
  boostCount: 0,
  boostCap: 1,
  dealCount: 0,
  dealCap: 2,
  campaignCount: 0,
  campaignCap: 1,
};

export const corolla: Vehicle = {
  id: 'vehicle-1',
  agencyId: 'agency-1',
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
  agencyId: 'agency-1',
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
  agencyId: 'agency-1',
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
