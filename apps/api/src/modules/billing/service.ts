import { randomUUID } from 'node:crypto';
import {
  agencies,
  agencyCampaigns,
  agencyPayments,
  users,
  vehicleBoosts,
  vehicleDeals,
  vehicles,
  type RentFlowDatabase,
} from '@rentflow/database';
import {
  billingStatusFor,
  dateInRange,
  datesOverlap,
  dealDailyRate,
  parseIsoDate,
  periodEndInclusive,
  planCaps,
  utcToday,
  vehicleCapFor,
  type AgencyCampaign,
  type AgencyOffice,
  type AgencyPayment,
  type AgencyPlan,
  type BillingCycle,
  type PaymentKind,
  type VehicleBoost,
  type VehicleDeal,
} from '@rentflow/shared';
import { and, asc, desc, eq, gte, isNull, sql } from 'drizzle-orm';
import { AppError } from '../../errors.js';

type AgencyRow = typeof agencies.$inferSelect;

export async function requireAgencyRow(
  db: RentFlowDatabase,
  agencyId: string,
): Promise<AgencyRow> {
  const [row] = await db
    .select()
    .from(agencies)
    .where(eq(agencies.id, agencyId))
    .limit(1);
  if (!row) throw new AppError(404, 'NOT_FOUND', 'Agency not found');
  return row;
}

export async function assertOfficeOpen(
  db: RentFlowDatabase,
  agencyId: string,
): Promise<void> {
  const row = await requireAgencyRow(db, agencyId);
  if (billingStatusFor(row.plan, row.planEndsAt) === 'PAST_DUE') {
    throw new AppError(
      403,
      'PLAN_PAST_DUE',
      'Plan payment is overdue',
    );
  }
}

function slotOpen(endsAt: string, today: string): boolean {
  return endsAt >= today;
}

async function countOpen(
  db: RentFlowDatabase,
  table: typeof vehicleBoosts | typeof vehicleDeals | typeof agencyCampaigns,
  agencyId: string,
  today: string,
): Promise<number> {
  const [row] = await db
    .select({ value: sql<number>`cast(count(*) as integer)` })
    .from(table)
    .where(and(eq(table.agencyId, agencyId), gte(table.endsAt, today)));
  return row?.value ?? 0;
}

export async function getAgencyOffice(
  db: RentFlowDatabase,
  agencyId: string,
): Promise<AgencyOffice> {
  const row = await requireAgencyRow(db, agencyId);
  const today = utcToday();
  const [vehicleCount] = await db
    .select({ value: sql<number>`cast(count(*) as integer)` })
    .from(vehicles)
    .where(eq(vehicles.agencyId, agencyId));
  const [staffCount] = await db
    .select({ value: sql<number>`cast(count(*) as integer)` })
    .from(users)
    .where(
      and(
        eq(users.agencyId, agencyId),
        sql`${users.role} IN ('AGENCY', 'STAFF')`,
      ),
    );
  const caps = planCaps[row.plan];
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    city: row.city,
    logoUrl: row.logoUrl,
    phone: row.phone,
    email: row.email,
    address: row.address,
    hours: row.hours,
    plan: row.plan,
    billingCycle: row.billingCycle,
    planEndsAt: row.plan === 'FREE' ? null : row.planEndsAt,
    billingStatus: billingStatusFor(row.plan, row.planEndsAt, today),
    vehicleCount: vehicleCount?.value ?? 0,
    vehicleCap: vehicleCapFor(row.plan, row.vehicleCap),
    staffCount: staffCount?.value ?? 0,
    staffCap: caps.staff,
    boostCount: await countOpen(db, vehicleBoosts, agencyId, today),
    boostCap: caps.boosts,
    dealCount: await countOpen(db, vehicleDeals, agencyId, today),
    dealCap: caps.deals,
    campaignCount: await countOpen(db, agencyCampaigns, agencyId, today),
    campaignCap: caps.campaigns,
  };
}

export async function setBillingCycle(
  db: RentFlowDatabase,
  agencyId: string,
  billingCycle: BillingCycle,
): Promise<AgencyOffice> {
  await db
    .update(agencies)
    .set({ billingCycle })
    .where(eq(agencies.id, agencyId));
  return getAgencyOffice(db, agencyId);
}

export async function assertVehicleSlot(
  db: RentFlowDatabase,
  agencyId: string,
): Promise<void> {
  const office = await getAgencyOffice(db, agencyId);
  if (office.vehicleCount >= office.vehicleCap) {
    throw new AppError(409, 'PLAN_LIMIT', 'Plan vehicle limit reached');
  }
}

export async function assertStaffSlot(
  db: RentFlowDatabase,
  agencyId: string,
): Promise<void> {
  const office = await getAgencyOffice(db, agencyId);
  if (office.staffCount >= office.staffCap) {
    throw new AppError(409, 'PLAN_LIMIT', 'Plan staff limit reached');
  }
}

function toPayment(row: typeof agencyPayments.$inferSelect): AgencyPayment {
  return {
    id: row.id,
    agencyId: row.agencyId,
    amountCents: row.amountCents,
    currency: 'DOP',
    kind: row.kind,
    paidAt: row.paidAt,
    usedAt: row.usedAt,
    recordedBy: row.recordedBy,
    createdAt: row.createdAt,
  };
}

export async function recordPayment(
  db: RentFlowDatabase,
  input: {
    agencyId: string;
    amountCents: number;
    kind: PaymentKind;
    paidAt: string;
    recordedBy: string;
  },
): Promise<AgencyPayment> {
  await requireAgencyRow(db, input.agencyId);
  if (!Number.isInteger(input.amountCents) || input.amountCents < 1) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Amount must be a positive integer');
  }
  if (!parseIsoDate(input.paidAt) && Number.isNaN(Date.parse(input.paidAt))) {
    throw new AppError(400, 'VALIDATION_ERROR', 'paidAt is invalid');
  }
  const [row] = await db
    .insert(agencyPayments)
    .values({
      id: randomUUID(),
      agencyId: input.agencyId,
      amountCents: input.amountCents,
      currency: 'DOP',
      kind: input.kind,
      paidAt: input.paidAt,
      usedAt: null,
      recordedBy: input.recordedBy,
      createdAt: new Date().toISOString(),
    })
    .returning();
  if (!row) throw new AppError(500, 'INTERNAL_ERROR', 'Could not record payment');
  return toPayment(row);
}

export async function listPayments(
  db: RentFlowDatabase,
  agencyId: string,
): Promise<AgencyPayment[]> {
  await requireAgencyRow(db, agencyId);
  const rows = await db
    .select()
    .from(agencyPayments)
    .where(eq(agencyPayments.agencyId, agencyId))
    .orderBy(desc(agencyPayments.createdAt), desc(agencyPayments.id));
  return rows.map(toPayment);
}

async function unusedPayment(
  db: RentFlowDatabase,
  agencyId: string,
  kind: PaymentKind,
): Promise<typeof agencyPayments.$inferSelect> {
  const [row] = await db
    .select()
    .from(agencyPayments)
    .where(
      and(
        eq(agencyPayments.agencyId, agencyId),
        eq(agencyPayments.kind, kind),
        isNull(agencyPayments.usedAt),
      ),
    )
    .orderBy(asc(agencyPayments.createdAt), asc(agencyPayments.id))
    .limit(1);
  if (!row) {
    throw new AppError(409, 'PAYMENT_REQUIRED', `A ${kind} payment is required`);
  }
  return row;
}

async function takePayment(
  db: RentFlowDatabase,
  agencyId: string,
  kind: PaymentKind,
): Promise<typeof agencyPayments.$inferSelect> {
  const row = await unusedPayment(db, agencyId, kind);
  const usedAt = new Date().toISOString();
  await db
    .update(agencyPayments)
    .set({ usedAt })
    .where(eq(agencyPayments.id, row.id));
  return { ...row, usedAt };
}

export async function setAgencyPlan(
  db: RentFlowDatabase,
  agencyId: string,
  input: { plan: AgencyPlan; vehicleCap?: number | null },
): Promise<AgencyRow> {
  const row = await requireAgencyRow(db, agencyId);
  const today = utcToday();
  const status = billingStatusFor(row.plan, row.planEndsAt, today);

  if (input.vehicleCap !== undefined && input.vehicleCap !== null) {
    if (input.plan !== 'PLUS' || input.vehicleCap <= 100) {
      throw new AppError(
        400,
        'VALIDATION_ERROR',
        'vehicleCap is only allowed above 100 on Plus',
      );
    }
  }

  if (input.plan === 'FREE') {
    await db
      .update(agencies)
      .set({
        plan: 'FREE',
        billingCycle: null,
        planEndsAt: null,
        vehicleCap: null,
      })
      .where(eq(agencies.id, agencyId));
    return requireAgencyRow(db, agencyId);
  }

  if (!row.billingCycle) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'The agency must pick a billing cycle first',
    );
  }

  const nextCap =
    input.plan === 'PLUS'
      ? (input.vehicleCap ?? row.vehicleCap)
      : null;
  const samePlan = row.plan === input.plan;
  const raisingCap =
    input.plan === 'PLUS' &&
    nextCap !== null &&
    nextCap !== row.vehicleCap;
  const extending = samePlan && status !== 'CURRENT';
  const upgrading = row.plan !== input.plan;
  const needsPayment = upgrading || raisingCap || extending || status === 'PAST_DUE';

  if (samePlan && !raisingCap && status === 'CURRENT' && !extending) {
    return row;
  }

  if (needsPayment) {
    await unusedPayment(db, agencyId, 'PLAN');
    if (status === 'PAST_DUE') {
      await unusedPayment(db, agencyId, 'LATE_FEE');
    }
    await takePayment(db, agencyId, 'PLAN');
    if (status === 'PAST_DUE') {
      await takePayment(db, agencyId, 'LATE_FEE');
    }
  }

  let planEndsAt = row.planEndsAt;
  if (!samePlan || extending || status === 'PAST_DUE' || !planEndsAt) {
    const start =
      samePlan && status !== 'PAST_DUE' && row.planEndsAt
        ? addDay(row.planEndsAt)
        : today;
    planEndsAt = periodEndInclusive(start, row.billingCycle);
  }

  await db
    .update(agencies)
    .set({
      plan: input.plan,
      planEndsAt,
      vehicleCap: input.plan === 'PLUS' ? nextCap : null,
    })
    .where(eq(agencies.id, agencyId));
  return requireAgencyRow(db, agencyId);
}

function addDay(isoDate: string): string {
  const date = parseIsoDate(isoDate);
  if (!date) throw new AppError(500, 'INTERNAL_ERROR', 'Invalid plan end date');
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function requireRange(startsAt: string, endsAt: string): void {
  if (!parseIsoDate(startsAt) || !parseIsoDate(endsAt) || endsAt <= startsAt) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Date range is invalid');
  }
}

function toBoost(row: typeof vehicleBoosts.$inferSelect): VehicleBoost {
  return {
    id: row.id,
    agencyId: row.agencyId,
    vehicleId: row.vehicleId,
    paymentId: row.paymentId,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    createdAt: row.createdAt,
  };
}

function toDeal(row: typeof vehicleDeals.$inferSelect): VehicleDeal {
  return {
    id: row.id,
    agencyId: row.agencyId,
    vehicleId: row.vehicleId,
    percentOff: row.percentOff,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    createdAt: row.createdAt,
  };
}

function toCampaign(row: typeof agencyCampaigns.$inferSelect): AgencyCampaign {
  return {
    id: row.id,
    agencyId: row.agencyId,
    paymentId: row.paymentId,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    createdAt: row.createdAt,
  };
}

export async function listBoosts(
  db: RentFlowDatabase,
  agencyId: string,
): Promise<VehicleBoost[]> {
  await requireAgencyRow(db, agencyId);
  const rows = await db
    .select()
    .from(vehicleBoosts)
    .where(eq(vehicleBoosts.agencyId, agencyId))
    .orderBy(desc(vehicleBoosts.createdAt));
  return rows.map(toBoost);
}

export async function createBoost(
  db: RentFlowDatabase,
  vehicleId: string,
  startsAt: string,
  endsAt: string,
): Promise<VehicleBoost> {
  requireRange(startsAt, endsAt);
  const [vehicle] = await db
    .select()
    .from(vehicles)
    .where(eq(vehicles.id, vehicleId))
    .limit(1);
  if (!vehicle) throw new AppError(404, 'NOT_FOUND', 'Vehicle not found');
  const agency = await requireAgencyRow(db, vehicle.agencyId);
  if (agency.plan === 'FREE') {
    throw new AppError(409, 'PLAN_LIMIT', 'This plan cannot feature a car');
  }
  const today = utcToday();
  const open = await countOpen(db, vehicleBoosts, agency.id, today);
  if (open >= planCaps[agency.plan].boosts) {
    throw new AppError(409, 'PLAN_LIMIT', 'Plan featured-car limit reached');
  }
  const existing = await db
    .select()
    .from(vehicleBoosts)
    .where(eq(vehicleBoosts.vehicleId, vehicleId));
  if (
    existing.some((row) =>
      datesOverlap(startsAt, endsAt, row.startsAt, row.endsAt),
    )
  ) {
    throw new AppError(409, 'BOOST_OVERLAP', 'This car already has a boost on those dates');
  }
  const payment = await takePayment(db, agency.id, 'BOOST');
  const [row] = await db
    .insert(vehicleBoosts)
    .values({
      id: randomUUID(),
      agencyId: agency.id,
      vehicleId,
      paymentId: payment.id,
      startsAt,
      endsAt,
      createdAt: new Date().toISOString(),
    })
    .returning();
  if (!row) throw new AppError(500, 'INTERNAL_ERROR', 'Could not create boost');
  return toBoost(row);
}

export async function deleteBoost(
  db: RentFlowDatabase,
  id: string,
): Promise<void> {
  const deleted = await db
    .delete(vehicleBoosts)
    .where(eq(vehicleBoosts.id, id))
    .returning({ id: vehicleBoosts.id });
  if (deleted.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Boost not found');
  }
}

export async function listCampaigns(
  db: RentFlowDatabase,
  agencyId: string,
): Promise<AgencyCampaign[]> {
  await requireAgencyRow(db, agencyId);
  const rows = await db
    .select()
    .from(agencyCampaigns)
    .where(eq(agencyCampaigns.agencyId, agencyId))
    .orderBy(desc(agencyCampaigns.createdAt));
  return rows.map(toCampaign);
}

export async function createCampaign(
  db: RentFlowDatabase,
  agencyId: string,
  startsAt: string,
  endsAt: string,
): Promise<AgencyCampaign> {
  requireRange(startsAt, endsAt);
  const agency = await requireAgencyRow(db, agencyId);
  if (agency.plan === 'FREE') {
    throw new AppError(409, 'PLAN_LIMIT', 'This plan cannot run a campaign');
  }
  const today = utcToday();
  const open = await countOpen(db, agencyCampaigns, agencyId, today);
  if (open >= planCaps[agency.plan].campaigns) {
    throw new AppError(409, 'PLAN_LIMIT', 'Plan campaign limit reached');
  }
  const existing = await db
    .select()
    .from(agencyCampaigns)
    .where(eq(agencyCampaigns.agencyId, agencyId));
  if (
    existing.some((row) =>
      datesOverlap(startsAt, endsAt, row.startsAt, row.endsAt),
    )
  ) {
    throw new AppError(
      409,
      'CAMPAIGN_OVERLAP',
      'This agency already has a campaign on those dates',
    );
  }
  const payment = await takePayment(db, agencyId, 'CAMPAIGN');
  const [row] = await db
    .insert(agencyCampaigns)
    .values({
      id: randomUUID(),
      agencyId,
      paymentId: payment.id,
      startsAt,
      endsAt,
      createdAt: new Date().toISOString(),
    })
    .returning();
  if (!row) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Could not create campaign');
  }
  return toCampaign(row);
}

export async function deleteCampaign(
  db: RentFlowDatabase,
  id: string,
): Promise<void> {
  const deleted = await db
    .delete(agencyCampaigns)
    .where(eq(agencyCampaigns.id, id))
    .returning({ id: agencyCampaigns.id });
  if (deleted.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'Campaign not found');
  }
}

export async function listDeals(
  db: RentFlowDatabase,
  agencyId: string,
): Promise<VehicleDeal[]> {
  const rows = await db
    .select()
    .from(vehicleDeals)
    .where(eq(vehicleDeals.agencyId, agencyId))
    .orderBy(desc(vehicleDeals.createdAt));
  return rows.map(toDeal);
}

async function requireDealVehicle(
  db: RentFlowDatabase,
  agencyId: string,
  vehicleId: string,
): Promise<typeof vehicles.$inferSelect> {
  const [vehicle] = await db
    .select()
    .from(vehicles)
    .where(eq(vehicles.id, vehicleId))
    .limit(1);
  if (!vehicle || vehicle.agencyId !== agencyId) {
    throw new AppError(404, 'NOT_FOUND', 'Vehicle not found');
  }
  return vehicle;
}

function assertDealPrice(dailyRate: number, percentOff: number): void {
  if (dealDailyRate(dailyRate, percentOff) < 1) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Deal price must stay at least 1');
  }
}

export async function createDeal(
  db: RentFlowDatabase,
  agencyId: string,
  input: {
    vehicleId: string;
    percentOff: number;
    startsAt: string;
    endsAt: string;
  },
): Promise<VehicleDeal> {
  requireRange(input.startsAt, input.endsAt);
  const agency = await requireAgencyRow(db, agencyId);
  if (agency.plan === 'FREE') {
    throw new AppError(409, 'PLAN_LIMIT', 'This plan cannot create a deal');
  }
  const today = utcToday();
  const open = await countOpen(db, vehicleDeals, agencyId, today);
  if (open >= planCaps[agency.plan].deals) {
    throw new AppError(409, 'PLAN_LIMIT', 'Plan deal limit reached');
  }
  const vehicle = await requireDealVehicle(db, agencyId, input.vehicleId);
  assertDealPrice(vehicle.dailyRate, input.percentOff);
  const existing = await db
    .select()
    .from(vehicleDeals)
    .where(eq(vehicleDeals.vehicleId, input.vehicleId));
  if (
    existing.some((row) =>
      datesOverlap(input.startsAt, input.endsAt, row.startsAt, row.endsAt),
    )
  ) {
    throw new AppError(409, 'DEAL_OVERLAP', 'This car already has a deal on those dates');
  }
  const [row] = await db
    .insert(vehicleDeals)
    .values({
      id: randomUUID(),
      agencyId,
      vehicleId: input.vehicleId,
      percentOff: input.percentOff,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      createdAt: new Date().toISOString(),
    })
    .returning();
  if (!row) throw new AppError(500, 'INTERNAL_ERROR', 'Could not create deal');
  return toDeal(row);
}

export async function updateDeal(
  db: RentFlowDatabase,
  agencyId: string,
  id: string,
  input: {
    vehicleId?: string;
    percentOff?: number;
    startsAt?: string;
    endsAt?: string;
  },
): Promise<VehicleDeal> {
  const [current] = await db
    .select()
    .from(vehicleDeals)
    .where(eq(vehicleDeals.id, id))
    .limit(1);
  if (!current || current.agencyId !== agencyId) {
    throw new AppError(404, 'NOT_FOUND', 'Deal not found');
  }
  const next = {
    vehicleId: input.vehicleId ?? current.vehicleId,
    percentOff: input.percentOff ?? current.percentOff,
    startsAt: input.startsAt ?? current.startsAt,
    endsAt: input.endsAt ?? current.endsAt,
  };
  requireRange(next.startsAt, next.endsAt);
  const vehicle = await requireDealVehicle(db, agencyId, next.vehicleId);
  assertDealPrice(vehicle.dailyRate, next.percentOff);
  const existing = await db
    .select()
    .from(vehicleDeals)
    .where(eq(vehicleDeals.vehicleId, next.vehicleId));
  if (
    existing.some(
      (row) =>
        row.id !== id &&
        datesOverlap(next.startsAt, next.endsAt, row.startsAt, row.endsAt),
    )
  ) {
    throw new AppError(409, 'DEAL_OVERLAP', 'This car already has a deal on those dates');
  }
  const [row] = await db
    .update(vehicleDeals)
    .set(next)
    .where(eq(vehicleDeals.id, id))
    .returning();
  if (!row) throw new AppError(500, 'INTERNAL_ERROR', 'Could not update deal');
  return toDeal(row);
}

export async function deleteDeal(
  db: RentFlowDatabase,
  agencyId: string,
  id: string,
): Promise<void> {
  const [current] = await db
    .select()
    .from(vehicleDeals)
    .where(eq(vehicleDeals.id, id))
    .limit(1);
  if (!current || current.agencyId !== agencyId) {
    throw new AppError(404, 'NOT_FOUND', 'Deal not found');
  }
  await db.delete(vehicleDeals).where(eq(vehicleDeals.id, id));
}

export async function openDealForVehicle(
  db: RentFlowDatabase,
  vehicleId: string,
): Promise<typeof vehicleDeals.$inferSelect | null> {
  const today = utcToday();
  const rows = await db
    .select()
    .from(vehicleDeals)
    .where(eq(vehicleDeals.vehicleId, vehicleId));
  return (
    rows.find((row) => slotOpen(row.endsAt, today)) ?? null
  );
}

export function dealFields(
  dailyRate: number,
  deal: typeof vehicleDeals.$inferSelect | null,
): {
  dealDailyRate: number | null;
  dealStartsAt: string | null;
  dealEndsAt: string | null;
} {
  if (!deal) {
    return { dealDailyRate: null, dealStartsAt: null, dealEndsAt: null };
  }
  return {
    dealDailyRate: dealDailyRate(dailyRate, deal.percentOff),
    dealStartsAt: deal.startsAt,
    dealEndsAt: deal.endsAt,
  };
}

export async function rateForReservation(
  db: RentFlowDatabase,
  vehicleId: string,
  dailyRate: number,
  startDate: string,
): Promise<number> {
  const rows = await db
    .select()
    .from(vehicleDeals)
    .where(eq(vehicleDeals.vehicleId, vehicleId));
  const deal = rows.find((row) =>
    dateInRange(startDate, row.startsAt, row.endsAt),
  );
  if (!deal) return dailyRate;
  return dealDailyRate(dailyRate, deal.percentOff);
}

export { slotOpen };
