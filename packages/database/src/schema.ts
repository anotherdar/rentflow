import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const agencies = pgTable(
  'agencies',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    phone: text('phone').notNull(),
    email: text('email').notNull(),
    address: text('address').notNull(),
    city: text('city').notNull(),
    hours: text('hours').notNull(),
    logoUrl: text('logo_url').notNull().default(''),
    status: text('status', { enum: ['ACTIVE', 'SUSPENDED'] })
      .notNull()
      .default('ACTIVE'),
    plan: text('plan', { enum: ['FREE', 'FLEET', 'PLUS'] })
      .notNull()
      .default('FREE'),
    billingCycle: text('billing_cycle', {
      enum: ['MONTHLY', 'SEMIANNUAL', 'YEARLY'],
    }),
    planEndsAt: text('plan_ends_at'),
    vehicleCap: integer('vehicle_cap'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('agencies_name_lower_idx').on(sql`lower(${table.name})`),
    uniqueIndex('agencies_slug_idx').on(table.slug),
    check(
      'agencies_status_check',
      sql`${table.status} IN ('ACTIVE', 'SUSPENDED')`,
    ),
    check(
      'agencies_plan_check',
      sql`${table.plan} IN ('FREE', 'FLEET', 'PLUS')`,
    ),
    check(
      'agencies_billing_cycle_check',
      sql`${table.billingCycle} IS NULL OR ${table.billingCycle} IN ('MONTHLY', 'SEMIANNUAL', 'YEARLY')`,
    ),
    check(
      'agencies_vehicle_cap_check',
      sql`${table.vehicleCap} IS NULL OR ${table.vehicleCap} > 100`,
    ),
    check(
      'agencies_name_check',
      sql`length(trim(${table.name})) > 0 AND length(${table.name}) <= 120`,
    ),
    check(
      'agencies_slug_check',
      sql`${table.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(${table.slug}) BETWEEN 2 AND 80`,
    ),
    check('agencies_phone_check', sql`length(trim(${table.phone})) > 0`),
    check('agencies_email_check', sql`length(trim(${table.email})) > 0`),
    check('agencies_address_check', sql`length(trim(${table.address})) > 0`),
    check('agencies_city_check', sql`length(trim(${table.city})) > 0`),
    check('agencies_hours_check', sql`length(trim(${table.hours})) > 0`),
  ],
);

export const users = pgTable(
  'users',
  {
    id: text('id').primaryKey(),
    fullName: text('full_name').notNull(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    role: text('role', {
      enum: ['OWNER', 'CLIENT', 'AGENCY', 'STAFF'],
    }).notNull(),
    agencyId: text('agency_id').references(() => agencies.id, {
      onDelete: 'restrict',
      onUpdate: 'cascade',
    }),
    phone: text('phone'),
    documentUrl: text('document_url'),
    privacyAcceptedAt: text('privacy_accepted_at'),
    tokenVersion: integer('token_version').notNull().default(0),
    failedLoginCount: integer('failed_login_count').notNull().default(0),
    lockedUntil: text('locked_until'),
    suspendedAt: text('suspended_at'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('users_role_idx').on(table.role),
    index('users_agency_idx').on(table.agencyId),
    check(
      'users_role_check',
      sql`${table.role} IN ('OWNER', 'CLIENT', 'AGENCY', 'STAFF')`,
    ),
    check(
      'users_agency_role_check',
      sql`(${table.role} IN ('OWNER', 'CLIENT') AND ${table.agencyId} IS NULL) OR (${table.role} = 'AGENCY' AND ${table.agencyId} IS NOT NULL) OR (${table.role} = 'STAFF')`,
    ),
    check('users_full_name_check', sql`length(trim(${table.fullName})) > 0`),
    check('users_password_hash_check', sql`length(${table.passwordHash}) > 0`),
    check(
      'users_failed_login_count_check',
      sql`${table.failedLoginCount} >= 0`,
    ),
  ],
);

export const vehicleCategories = pgTable(
  'vehicle_categories',
  {
    id: text('id').primaryKey(),
    agencyId: text('agency_id')
      .notNull()
      .references(() => agencies.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    status: text('status', { enum: ['ACTIVE', 'INACTIVE'] }).notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('vehicle_categories_agency_idx').on(table.agencyId),
    check(
      'vehicle_categories_status_check',
      sql`${table.status} IN ('ACTIVE', 'INACTIVE')`,
    ),
    check(
      'vehicle_categories_name_check',
      sql`length(trim(${table.name})) > 0 AND length(${table.name}) <= 80`,
    ),
    check(
      'vehicle_categories_description_check',
      sql`length(${table.description}) <= 240`,
    ),
    uniqueIndex('vehicle_categories_agency_name_lower_idx').on(
      table.agencyId,
      sql`lower(${table.name})`,
    ),
  ],
);

export const vehicles = pgTable(
  'vehicles',
  {
    id: text('id').primaryKey(),
    agencyId: text('agency_id')
      .notNull()
      .references(() => agencies.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    licensePlate: text('license_plate').notNull(),
    brand: text('brand').notNull(),
    model: text('model').notNull(),
    year: integer('year').notNull(),
    dailyRate: integer('daily_rate').notNull(),
    currency: text('currency', { enum: ['DOP', 'USD'] })
      .notNull()
      .default('USD'),
    status: text('status', {
      enum: ['AVAILABLE', 'RENTED', 'INSPECTION', 'CLEANING', 'MAINTENANCE'],
    }).notNull(),
    categoryId: text('category_id')
      .notNull()
      .references(() => vehicleCategories.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    imageUrl: text('image_url'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('vehicles_agency_plate_idx').on(
      table.agencyId,
      table.licensePlate,
    ),
    index('vehicles_agency_idx').on(table.agencyId),
    index('vehicles_status_idx').on(table.status),
    index('vehicles_category_idx').on(table.categoryId),
    check(
      'vehicles_status_check',
      sql`${table.status} IN ('AVAILABLE', 'RENTED', 'INSPECTION', 'CLEANING', 'MAINTENANCE')`,
    ),
    check('vehicles_daily_rate_check', sql`${table.dailyRate} > 0`),
    check('vehicles_currency_check', sql`${table.currency} IN ('DOP', 'USD')`),
    check('vehicles_year_check', sql`${table.year} BETWEEN 1980 AND 2100`),
    check('vehicles_brand_check', sql`length(trim(${table.brand})) > 0`),
    check('vehicles_model_check', sql`length(trim(${table.model})) > 0`),
    check('vehicles_plate_check', sql`length(trim(${table.licensePlate})) > 0`),
  ],
);

export const reservations = pgTable(
  'reservations',
  {
    id: text('id').primaryKey(),
    agencyId: text('agency_id')
      .notNull()
      .references(() => agencies.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    vehicleId: text('vehicle_id')
      .notNull()
      .references(() => vehicles.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    startDate: text('start_date').notNull(),
    endDate: text('end_date').notNull(),
    totalCost: integer('total_cost').notNull(),
    currency: text('currency', { enum: ['DOP', 'USD'] })
      .notNull()
      .default('USD'),
    status: text('status', {
      enum: ['PENDING', 'APPROVED', 'ACTIVE', 'COMPLETED', 'CANCELLED'],
    }).notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('reservations_agency_idx').on(table.agencyId),
    index('reservations_user_idx').on(table.userId),
    index('reservations_vehicle_dates_idx').on(
      table.vehicleId,
      table.startDate,
      table.endDate,
    ),
    index('reservations_status_idx').on(table.status),
    check(
      'reservations_status_check',
      sql`${table.status} IN ('PENDING', 'APPROVED', 'ACTIVE', 'COMPLETED', 'CANCELLED')`,
    ),
    check(
      'reservations_dates_check',
      sql`${table.startDate} < ${table.endDate}`,
    ),
    check('reservations_total_cost_check', sql`${table.totalCost} > 0`),
    check(
      'reservations_currency_check',
      sql`${table.currency} IN ('DOP', 'USD')`,
    ),
  ],
);

export const contracts = pgTable(
  'contracts',
  {
    id: text('id').primaryKey(),
    agencyId: text('agency_id')
      .notNull()
      .references(() => agencies.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    reservationId: text('reservation_id')
      .notNull()
      .unique()
      .references(() => reservations.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    pdfUrl: text('pdf_url').notNull(),
    signedAt: text('signed_at').notNull(),
  },
  (table) => [
    index('contracts_agency_idx').on(table.agencyId),
    check('contracts_pdf_url_check', sql`length(${table.pdfUrl}) > 0`),
  ],
);

export const rentalTerms = pgTable(
  'rental_terms',
  {
    id: text('id').primaryKey(),
    agencyId: text('agency_id')
      .notNull()
      .unique()
      .references(() => agencies.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    body: text('body').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    check(
      'rental_terms_body_check',
      sql`length(trim(${table.body})) > 0 AND length(${table.body}) <= 10000`,
    ),
  ],
);

export const agencyPayments = pgTable(
  'agency_payments',
  {
    id: text('id').primaryKey(),
    agencyId: text('agency_id')
      .notNull()
      .references(() => agencies.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    amountCents: integer('amount_cents').notNull(),
    currency: text('currency', { enum: ['DOP'] })
      .notNull()
      .default('DOP'),
    kind: text('kind', {
      enum: ['PLAN', 'BOOST', 'CAMPAIGN', 'LATE_FEE'],
    }).notNull(),
    paidAt: text('paid_at').notNull(),
    usedAt: text('used_at'),
    recordedBy: text('recorded_by')
      .notNull()
      .references(() => users.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('agency_payments_agency_idx').on(table.agencyId),
    check('agency_payments_amount_check', sql`${table.amountCents} > 0`),
    check('agency_payments_currency_check', sql`${table.currency} = 'DOP'`),
    check(
      'agency_payments_kind_check',
      sql`${table.kind} IN ('PLAN', 'BOOST', 'CAMPAIGN', 'LATE_FEE')`,
    ),
  ],
);

export const vehicleBoosts = pgTable(
  'vehicle_boosts',
  {
    id: text('id').primaryKey(),
    agencyId: text('agency_id')
      .notNull()
      .references(() => agencies.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    vehicleId: text('vehicle_id')
      .notNull()
      .references(() => vehicles.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    paymentId: text('payment_id')
      .notNull()
      .references(() => agencyPayments.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    startsAt: text('starts_at').notNull(),
    endsAt: text('ends_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('vehicle_boosts_agency_idx').on(table.agencyId),
    index('vehicle_boosts_vehicle_idx').on(table.vehicleId),
    check(
      'vehicle_boosts_dates_check',
      sql`${table.endsAt} > ${table.startsAt}`,
    ),
  ],
);

export const vehicleDeals = pgTable(
  'vehicle_deals',
  {
    id: text('id').primaryKey(),
    agencyId: text('agency_id')
      .notNull()
      .references(() => agencies.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    vehicleId: text('vehicle_id')
      .notNull()
      .references(() => vehicles.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    percentOff: integer('percent_off').notNull(),
    startsAt: text('starts_at').notNull(),
    endsAt: text('ends_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('vehicle_deals_agency_idx').on(table.agencyId),
    index('vehicle_deals_vehicle_idx').on(table.vehicleId),
    check(
      'vehicle_deals_percent_check',
      sql`${table.percentOff} BETWEEN 1 AND 90`,
    ),
    check('vehicle_deals_dates_check', sql`${table.endsAt} > ${table.startsAt}`),
  ],
);

export const agencyCampaigns = pgTable(
  'agency_campaigns',
  {
    id: text('id').primaryKey(),
    agencyId: text('agency_id')
      .notNull()
      .references(() => agencies.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    paymentId: text('payment_id')
      .notNull()
      .references(() => agencyPayments.id, {
        onDelete: 'restrict',
        onUpdate: 'cascade',
      }),
    startsAt: text('starts_at').notNull(),
    endsAt: text('ends_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('agency_campaigns_agency_idx').on(table.agencyId),
    check(
      'agency_campaigns_dates_check',
      sql`${table.endsAt} > ${table.startsAt}`,
    ),
  ],
);
