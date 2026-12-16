import {
  currencies,
  vehicleStatuses,
  type Vehicle,
  type VehicleStatus,
} from '@rentflow/shared';
import { z } from 'zod';
import { zMsg } from '@/i18n/message.js';
import type { VehicleWrite } from '@rentflow/client';

export const vehicleFormSchema = z.object({
  licensePlate: z
    .string()
    .trim()
    .min(1, zMsg('validation.plateRequired'))
    .max(32, zMsg('validation.plateTooLong')),
  brand: z.string().trim().min(1, zMsg('validation.brandRequired')).max(80),
  model: z.string().trim().min(1, zMsg('validation.modelRequired')).max(80),
  year: z
    .string()
    .trim()
    .regex(/^\d{4}$/, zMsg('validation.yearFormat'))
    .refine((value) => {
      const year = Number(value);
      return year >= 1980 && year <= 2100;
    }, zMsg('validation.yearRange')),
  dailyRate: z
    .string()
    .trim()
    .min(1, zMsg('validation.rateRequired'))
    .refine((value) => {
      const amount = Number(value);
      return Number.isFinite(amount) && amount > 0;
    }, zMsg('validation.ratePositive')),
  currency: z.enum(currencies),
  status: z.enum(vehicleStatuses),
  categoryId: z.string().min(1, zMsg('validation.categoryRequired')),
});

export type VehicleFormValues = z.infer<typeof vehicleFormSchema>;

export function toVehicleWrite(
  values: VehicleFormValues,
): Omit<VehicleWrite, 'imageUrl'> {
  return {
    licensePlate: values.licensePlate.trim(),
    brand: values.brand.trim(),
    model: values.model.trim(),
    year: Number(values.year),
    dailyRate: Math.round(Number(values.dailyRate) * 100),
    currency: values.currency,
    status: values.status,
    categoryId: values.categoryId,
  };
}

export function toFormValues(vehicle?: Vehicle | null): VehicleFormValues {
  return {
    licensePlate: vehicle?.licensePlate ?? '',
    brand: vehicle?.brand ?? '',
    model: vehicle?.model ?? '',
    year: vehicle ? String(vehicle.year) : '',
    dailyRate: vehicle ? String(vehicle.dailyRate / 100) : '',
    currency: vehicle?.currency ?? 'USD',
    status: vehicle?.status ?? 'AVAILABLE',
    categoryId: vehicle?.categoryId ?? '',
  };
}

export const vehicleStatusFilters = [
  'ALL',
  'AVAILABLE',
  'RENTED',
  'INSPECTION',
  'CLEANING',
  'MAINTENANCE',
] as const satisfies readonly (VehicleStatus | 'ALL')[];
