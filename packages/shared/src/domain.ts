export const userRoles = ['OWNER', 'CLIENT', 'AGENCY', 'STAFF'] as const;
export type UserRole = (typeof userRoles)[number];

export const officeRoles = ['AGENCY', 'STAFF'] as const;
export type OfficeRole = (typeof officeRoles)[number];

export function isOfficeRole(role: UserRole): role is OfficeRole {
  return role === 'AGENCY' || role === 'STAFF';
}

export function isOwnerPanel(
  role: UserRole,
  agencyId: string | null,
): boolean {
  return role === 'OWNER' || (role === 'STAFF' && agencyId === null);
}

export function isAgencyOffice(
  role: UserRole,
  agencyId: string | null,
): boolean {
  return Boolean(agencyId) && (role === 'AGENCY' || role === 'STAFF');
}

export const agencyStatuses = ['ACTIVE', 'SUSPENDED'] as const;
export type AgencyStatus = (typeof agencyStatuses)[number];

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

export const agencySlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isAgencySlug(value: string): boolean {
  return (
    value.length >= 2 && value.length <= 80 && agencySlugPattern.test(value)
  );
}

export function slugFromAgencyName(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
  if (isAgencySlug(slug)) return slug;
  if (slug.length === 1) return `${slug}0`;
  return 'agency';
}
