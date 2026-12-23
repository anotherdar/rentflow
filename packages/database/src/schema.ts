import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable(
  'users',
  {
    id: text('id').primaryKey(),
    fullName: text('full_name').notNull(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    role: text('role', { enum: ['CLIENT', 'ADMIN'] }).notNull(),
    phone: text('phone'),
    documentUrl: text('document_url'),
    privacyAcceptedAt: text('privacy_accepted_at'),
    tokenVersion: integer('token_version').notNull().default(0),
    failedLoginCount: integer('failed_login_count').notNull().default(0),
    lockedUntil: text('locked_until'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    index('users_role_idx').on(table.role),
    check('users_role_check', sql`${table.role} IN ('CLIENT', 'ADMIN')`),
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
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    status: text('status', { enum: ['ACTIVE', 'INACTIVE'] }).notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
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
    uniqueIndex('vehicle_categories_name_lower_idx').on(
      sql`lower(${table.name})`,
    ),
  ],
);

export const vehicles = pgTable(
  'vehicles',
  {
    id: text('id').primaryKey(),
    licensePlate: text('license_plate').notNull().unique(),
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
    check('contracts_pdf_url_check', sql`length(${table.pdfUrl}) > 0`),
  ],
);

export const rentalTerms = pgTable(
  'rental_terms',
  {
    id: text('id').primaryKey(),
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
