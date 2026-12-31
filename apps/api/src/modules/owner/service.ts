import { randomUUID } from 'node:crypto';
import {
  agencies,
  contracts,
  reservations,
  users,
  vehicles,
  type RentFlowDatabase,
} from '@rentflow/database';
import {
  billingStatusFor,
  agencyStatuses,
  reservationStatuses,
  userRoles,
  vehicleStatuses,
  type Currency,
  type MonthlyRevenuePoint,
  type OwnerAgencyDetail,
  type OwnerAgencyRow,
  type OwnerAgencyStaff,
  type OwnerReport,
  type OwnerUser,
  type OwnerUserDetail,
  type OwnerUserReservation,
  type Page,
  type ReservationStatus,
  type RevenueTotals,
  type StatusCounts,
  type UserRole,
  type VehicleStatus,
} from '@rentflow/shared';
import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { AppError, isCheckViolation, isUniqueViolation } from '../../errors.js';
import { pageResult, rowTotal, type PageBounds } from '../../pagination.js';
import { hashPassword } from '../../security/password.js';

const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const earningStatuses = new Set<ReservationStatus>(['ACTIVE', 'COMPLETED']);

export type OwnerStaffInput = {
  fullName: string;
  email: string;
  password: string;
  phone?: string | null;
  role?: UserRole;
  agencyId?: string | null;
};

export type OwnerUserFilter = {
  role?: UserRole;
  q?: string;
};

function emptyCounts<T extends string>(keys: readonly T[]): StatusCounts<T> {
  const counts = {} as StatusCounts<T>;
  for (const key of keys) counts[key] = 0;
  return counts;
}

function emptyRevenue(): RevenueTotals {
  return { DOP: 0, USD: 0 };
}

function monthKey(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function monthlyPoints(now = new Date(), months = 6): MonthlyRevenuePoint[] {
  const points: MonthlyRevenuePoint[] = [];
  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1),
    );
    points.push({ month: monthKey(date), DOP: 0, USD: 0 });
  }
  return points;
}

function addRevenue(
  totals: RevenueTotals,
  currency: Currency,
  amount: number,
): void {
  totals[currency] += amount;
}

function toOwnerUser(user: typeof users.$inferSelect): OwnerUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    phone: user.phone,
    agencyId: user.agencyId,
    suspendedAt: user.suspendedAt,
    lockedUntil: user.lockedUntil,
    createdAt: user.createdAt,
  };
}

function toStaff(user: typeof users.$inferSelect): OwnerAgencyStaff {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    suspendedAt: user.suspendedAt,
  };
}

function cleanName(value: string): string {
  const fullName = value.trim();
  if (!fullName || fullName.length > 200) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Full name is required');
  }
  return fullName;
}

function cleanEmail(value: string): string {
  const email = value.trim().toLowerCase();
  if (!emailPattern.test(email) || email.length > 254) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Email is invalid');
  }
  return email;
}

function cleanPhone(
  value: string | null | undefined,
): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const phone = value.trim();
  if (!phone) return null;
  if (phone.length > 32) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Phone is too long');
  }
  return phone;
}

function cleanPassword(value: string): string {
  if (value.length < 8 || value.length > 128) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Password must be at least 8 characters',
    );
  }
  return value;
}

function loginLocked(lockedUntil: string | null, now: string): boolean {
  return lockedUntil !== null && lockedUntil > now;
}

type AgencyStats = {
  staffCount: number;
  vehicleCount: number;
  vehiclesByStatus: StatusCounts<VehicleStatus>;
  reservationsByStatus: StatusCounts<ReservationStatus>;
  signedContractCount: number;
  clientCount: number;
  revenue: RevenueTotals;
};

function emptyAgencyStats(): AgencyStats {
  return {
    staffCount: 0,
    vehicleCount: 0,
    vehiclesByStatus: emptyCounts(vehicleStatuses),
    reservationsByStatus: emptyCounts(reservationStatuses),
    signedContractCount: 0,
    clientCount: 0,
    revenue: emptyRevenue(),
  };
}

async function loadAgencyStats(
  db: RentFlowDatabase,
  agencyIds: string[],
): Promise<Map<string, AgencyStats>> {
  const stats = new Map<string, AgencyStats>();
  for (const id of agencyIds) stats.set(id, emptyAgencyStats());
  if (agencyIds.length === 0) return stats;

  const staffRows = await db
    .select({
      agencyId: users.agencyId,
      role: users.role,
    })
    .from(users)
    .where(
      and(
        inArray(users.agencyId, agencyIds),
        inArray(users.role, ['AGENCY', 'STAFF']),
      ),
    );
  for (const row of staffRows) {
    if (!row.agencyId) continue;
    const current = stats.get(row.agencyId);
    if (!current) continue;
    current.staffCount += 1;
  }

  const vehicleRows = await db
    .select({
      agencyId: vehicles.agencyId,
      status: vehicles.status,
    })
    .from(vehicles)
    .where(inArray(vehicles.agencyId, agencyIds));
  for (const row of vehicleRows) {
    const current = stats.get(row.agencyId);
    if (!current) continue;
    current.vehicleCount += 1;
    current.vehiclesByStatus[row.status] += 1;
  }

  const reservationRows = await db
    .select({
      agencyId: reservations.agencyId,
      userId: reservations.userId,
      status: reservations.status,
      currency: reservations.currency,
      totalCost: reservations.totalCost,
    })
    .from(reservations)
    .where(inArray(reservations.agencyId, agencyIds));
  const clientsByAgency = new Map<string, Set<string>>();
  for (const id of agencyIds) clientsByAgency.set(id, new Set());
  for (const row of reservationRows) {
    const current = stats.get(row.agencyId);
    if (!current) continue;
    current.reservationsByStatus[row.status] += 1;
    const clients = clientsByAgency.get(row.agencyId);
    if (clients) clients.add(row.userId);
    if (earningStatuses.has(row.status)) {
      addRevenue(current.revenue, row.currency, row.totalCost);
    }
  }

  const clientIds = [...new Set(reservationRows.map((row) => row.userId))];
  const clientUsers =
    clientIds.length === 0
      ? []
      : await db
          .select({ id: users.id, role: users.role })
          .from(users)
          .where(inArray(users.id, clientIds));
  const clientRole = new Set(
    clientUsers.filter((row) => row.role === 'CLIENT').map((row) => row.id),
  );
  for (const [agencyId, ids] of clientsByAgency) {
    const current = stats.get(agencyId);
    if (!current) continue;
    let count = 0;
    for (const id of ids) {
      if (clientRole.has(id)) count += 1;
    }
    current.clientCount = count;
  }

  const contractRows = await db
    .select({ agencyId: contracts.agencyId })
    .from(contracts)
    .where(inArray(contracts.agencyId, agencyIds));
  for (const row of contractRows) {
    const current = stats.get(row.agencyId);
    if (!current) continue;
    current.signedContractCount += 1;
  }

  return stats;
}

function toAgencyRow(
  row: typeof agencies.$inferSelect,
  stats: AgencyStats,
): OwnerAgencyRow {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    city: row.city,
    status: row.status,
    createdAt: row.createdAt,
    staffCount: stats.staffCount,
    vehicleCount: stats.vehicleCount,
    vehiclesByStatus: stats.vehiclesByStatus,
    reservationsByStatus: stats.reservationsByStatus,
    signedContractCount: stats.signedContractCount,
    clientCount: stats.clientCount,
    revenue: stats.revenue,
  };
}

async function agencyRowsFor(
  db: RentFlowDatabase,
  rows: Array<typeof agencies.$inferSelect>,
): Promise<OwnerAgencyRow[]> {
  const stats = await loadAgencyStats(
    db,
    rows.map((row) => row.id),
  );
  return rows.map((row) => {
    const current = stats.get(row.id);
    if (!current) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not load agency stats');
    }
    return toAgencyRow(row, current);
  });
}

export async function listOwnerAgencies(
  db: RentFlowDatabase,
  page?: PageBounds,
): Promise<OwnerAgencyRow[] | Page<OwnerAgencyRow>> {
  if (!page) {
    const rows = await db.select().from(agencies).orderBy(asc(agencies.name));
    return agencyRowsFor(db, rows);
  }

  const [counted] = await db
    .select({ total: sql<number>`cast(count(*) as integer)` })
    .from(agencies);
  if (!counted) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Could not count agencies');
  }
  const rows = await db
    .select()
    .from(agencies)
    .orderBy(asc(agencies.name))
    .limit(page.pageSize)
    .offset((page.page - 1) * page.pageSize);
  return pageResult(
    await agencyRowsFor(db, rows),
    page,
    rowTotal(counted.total),
  );
}

export async function getOwnerAgency(
  db: RentFlowDatabase,
  id: string,
): Promise<OwnerAgencyDetail> {
  const [row] = await db
    .select()
    .from(agencies)
    .where(eq(agencies.id, id))
    .limit(1);
  if (!row) throw new AppError(404, 'NOT_FOUND', 'Agency not found');
  const [listed] = await agencyRowsFor(db, [row]);
  if (!listed) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Could not load agency');
  }
  const staffRows = await db
    .select()
    .from(users)
    .where(
      and(eq(users.agencyId, id), inArray(users.role, ['AGENCY', 'STAFF'])),
    )
    .orderBy(asc(users.fullName));
  return {
    ...listed,
    phone: row.phone,
    email: row.email,
    address: row.address,
    hours: row.hours,
    logoUrl: row.logoUrl,
    staff: staffRows.map(toStaff),
    plan: row.plan,
    billingCycle: row.billingCycle,
    planEndsAt: row.plan === 'FREE' ? null : row.planEndsAt,
    billingStatus: billingStatusFor(row.plan, row.planEndsAt),
    vehicleCap: row.vehicleCap,
  };
}

export async function suspendOwnerAgency(
  db: RentFlowDatabase,
  id: string,
): Promise<OwnerAgencyDetail> {
  const [row] = await db
    .select()
    .from(agencies)
    .where(eq(agencies.id, id))
    .limit(1);
  if (!row) throw new AppError(404, 'NOT_FOUND', 'Agency not found');
  if (row.status === 'SUSPENDED') {
    throw new AppError(409, 'ALREADY_SUSPENDED', 'Agency is already suspended');
  }
  await db
    .update(agencies)
    .set({ status: 'SUSPENDED' })
    .where(eq(agencies.id, id));
  return getOwnerAgency(db, id);
}

export async function restoreOwnerAgency(
  db: RentFlowDatabase,
  id: string,
): Promise<OwnerAgencyDetail> {
  const [row] = await db
    .select()
    .from(agencies)
    .where(eq(agencies.id, id))
    .limit(1);
  if (!row) throw new AppError(404, 'NOT_FOUND', 'Agency not found');
  if (row.status === 'ACTIVE') {
    throw new AppError(409, 'ALREADY_ACTIVE', 'Agency is already active');
  }
  await db.update(agencies).set({ status: 'ACTIVE' }).where(eq(agencies.id, id));
  return getOwnerAgency(db, id);
}

function userListWhere(filter: OwnerUserFilter) {
  const clauses = [];
  if (filter.role) clauses.push(eq(users.role, filter.role));
  const needle = filter.q?.trim() ?? '';
  if (needle) {
    const pattern = `%${needle}%`;
    const match = or(ilike(users.email, pattern), ilike(users.fullName, pattern));
    if (!match) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not search users');
    }
    clauses.push(match);
  }
  if (clauses.length === 0) return undefined;
  return and(...clauses);
}

export async function listOwnerUsers(
  db: RentFlowDatabase,
  filter: OwnerUserFilter,
  page?: PageBounds,
): Promise<OwnerUser[] | Page<OwnerUser>> {
  const where = userListWhere(filter);
  if (!page) {
    const rows = where
      ? await db
          .select()
          .from(users)
          .where(where)
          .orderBy(desc(users.createdAt))
      : await db.select().from(users).orderBy(desc(users.createdAt));
    return rows.map(toOwnerUser);
  }

  const countedQuery = db
    .select({ total: sql<number>`cast(count(*) as integer)` })
    .from(users);
  const [counted] = where
    ? await countedQuery.where(where)
    : await countedQuery;
  if (!counted) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Could not count users');
  }
  const listQuery = db.select().from(users);
  const rows = where
    ? await listQuery
        .where(where)
        .orderBy(desc(users.createdAt))
        .limit(page.pageSize)
        .offset((page.page - 1) * page.pageSize)
    : await listQuery
        .orderBy(desc(users.createdAt))
        .limit(page.pageSize)
        .offset((page.page - 1) * page.pageSize);
  return pageResult(rows.map(toOwnerUser), page, rowTotal(counted.total));
}

export async function getOwnerUser(
  db: RentFlowDatabase,
  id: string,
): Promise<OwnerUserDetail> {
  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
  const reservationRows = await db
    .select({
      id: reservations.id,
      agencyId: reservations.agencyId,
      agencyName: agencies.name,
      vehicleId: reservations.vehicleId,
      status: reservations.status,
      startDate: reservations.startDate,
      endDate: reservations.endDate,
      currency: reservations.currency,
      totalCost: reservations.totalCost,
    })
    .from(reservations)
    .innerJoin(agencies, eq(reservations.agencyId, agencies.id))
    .where(eq(reservations.userId, id))
    .orderBy(desc(reservations.createdAt));
  const items: OwnerUserReservation[] = reservationRows.map((row) => ({
    id: row.id,
    agencyId: row.agencyId,
    agencyName: row.agencyName,
    vehicleId: row.vehicleId,
    status: row.status,
    startDate: row.startDate,
    endDate: row.endDate,
    currency: row.currency,
    totalCost: row.totalCost,
  }));
  return { ...toOwnerUser(user), reservations: items };
}

async function requireUser(
  db: RentFlowDatabase,
  id: string,
): Promise<typeof users.$inferSelect> {
  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
  return user;
}

export async function suspendOwnerUser(
  db: RentFlowDatabase,
  id: string,
  actorId: string,
): Promise<OwnerUser> {
  if (id === actorId) {
    throw new AppError(
      409,
      'CANNOT_SUSPEND_SELF',
      'You cannot suspend your own account',
    );
  }
  const user = await requireUser(db, id);
  if (user.suspendedAt) {
    throw new AppError(409, 'ALREADY_SUSPENDED', 'User is already suspended');
  }
  if (user.role === 'OWNER') {
    const owners = await db
      .select({ id: users.id, suspendedAt: users.suspendedAt })
      .from(users)
      .where(eq(users.role, 'OWNER'));
    const activeOwners = owners.filter((row) => row.suspendedAt === null);
    if (activeOwners.length <= 1) {
      throw new AppError(
        409,
        'LAST_OWNER',
        'The last owner cannot be suspended',
      );
    }
  }
  const [updated] = await db
    .update(users)
    .set({
      suspendedAt: new Date().toISOString(),
      tokenVersion: sql`${users.tokenVersion} + 1`,
    })
    .where(eq(users.id, id))
    .returning();
  if (!updated) throw new AppError(500, 'INTERNAL_ERROR', 'Could not suspend user');
  return toOwnerUser(updated);
}

export async function restoreOwnerUser(
  db: RentFlowDatabase,
  id: string,
): Promise<OwnerUser> {
  const user = await requireUser(db, id);
  if (!user.suspendedAt) {
    throw new AppError(409, 'ALREADY_ACTIVE', 'User is not suspended');
  }
  const [updated] = await db
    .update(users)
    .set({ suspendedAt: null })
    .where(eq(users.id, id))
    .returning();
  if (!updated) throw new AppError(500, 'INTERNAL_ERROR', 'Could not restore user');
  return toOwnerUser(updated);
}

export async function unlockOwnerUser(
  db: RentFlowDatabase,
  id: string,
): Promise<OwnerUser> {
  const user = await requireUser(db, id);
  if (!loginLocked(user.lockedUntil, new Date().toISOString())) {
    throw new AppError(409, 'NOT_LOCKED', 'User is not locked');
  }
  const [updated] = await db
    .update(users)
    .set({ failedLoginCount: 0, lockedUntil: null })
    .where(eq(users.id, id))
    .returning();
  if (!updated) throw new AppError(500, 'INTERNAL_ERROR', 'Could not unlock user');
  return toOwnerUser(updated);
}

export async function createOwnerStaff(
  db: RentFlowDatabase,
  input: OwnerStaffInput,
): Promise<OwnerUser> {
  if (input.agencyId !== undefined) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'You do not have access to this resource',
    );
  }
  if (input.role !== undefined && input.role !== 'STAFF') {
    throw new AppError(
      403,
      'FORBIDDEN',
      'You do not have access to this resource',
    );
  }
  const fullName = cleanName(input.fullName);
  const email = cleanEmail(input.email);
  const password = cleanPassword(input.password);
  const phone = cleanPhone(input.phone) ?? null;

  try {
    const [user] = await db
      .insert(users)
      .values({
        id: randomUUID(),
        fullName,
        email,
        passwordHash: await hashPassword(password),
        role: 'STAFF',
        agencyId: null,
        phone,
        createdAt: new Date().toISOString(),
      })
      .returning();
    if (!user) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Could not create user');
    }
    return toOwnerUser(user);
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isUniqueViolation(error)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Email is already registered');
    }
    if (isCheckViolation(error)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'User data is invalid');
    }
    throw error;
  }
}

export async function getOwnerReport(db: RentFlowDatabase): Promise<OwnerReport> {
  const agencyRows = await db
    .select({ status: agencies.status })
    .from(agencies);
  const agencyCounts = emptyCounts(agencyStatuses);
  for (const row of agencyRows) agencyCounts[row.status] += 1;

  const userRows = await db.select({ role: users.role }).from(users);
  const usersByRole = emptyCounts(userRoles);
  for (const row of userRows) usersByRole[row.role] += 1;

  const vehicleRows = await db
    .select({ status: vehicles.status })
    .from(vehicles);
  const vehiclesByStatus = emptyCounts(vehicleStatuses);
  for (const row of vehicleRows) vehiclesByStatus[row.status] += 1;

  const reservationRows = await db
    .select({
      status: reservations.status,
      currency: reservations.currency,
      totalCost: reservations.totalCost,
      createdAt: reservations.createdAt,
    })
    .from(reservations);
  const reservationsByStatus = emptyCounts(reservationStatuses);
  const revenue = emptyRevenue();
  const monthlyRevenue = monthlyPoints();
  const monthIndex = new Map(
    monthlyRevenue.map((point) => [point.month, point]),
  );
  for (const row of reservationRows) {
    reservationsByStatus[row.status] += 1;
    if (!earningStatuses.has(row.status)) continue;
    addRevenue(revenue, row.currency, row.totalCost);
    const point = monthIndex.get(monthKey(new Date(row.createdAt)));
    if (!point) continue;
    point[row.currency] += row.totalCost;
  }

  const [contractCount] = await db
    .select({ total: sql<number>`cast(count(*) as integer)` })
    .from(contracts);
  if (!contractCount) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Could not count contracts');
  }

  return {
    agencies: agencyCounts,
    usersByRole,
    vehiclesByStatus,
    reservationsByStatus,
    signedContractCount: rowTotal(contractCount.total),
    revenue,
    monthlyRevenue,
  };
}
