import {
  vehicleCategories,
  vehicleStatuses,
  type Vehicle,
  type VehicleStatus,
} from '@rentflow/shared';
import { z } from 'zod';
import type { VehicleWrite } from '@/lib/api.js';

export const vehicleFormSchema = z.object({
  licensePlate: z
    .string()
    .trim()
    .min(1, 'License plate is required')
    .max(32, 'License plate is too long'),
  brand: z.string().trim().min(1, 'Brand is required').max(80),
  model: z.string().trim().min(1, 'Model is required').max(80),
  year: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Enter a four-digit year')
    .refine((value) => {
      const year = Number(value);
      return year >= 1980 && year <= 2100;
    }, 'Year must be between 1980 and 2100'),
  dailyRate: z
    .string()
    .trim()
    .min(1, 'Daily rate is required')
    .refine((value) => {
      const amount = Number(value);
      return Number.isFinite(amount) && amount > 0;
    }, 'Enter a daily rate greater than 0'),
  status: z.enum(vehicleStatuses),
  category: z.enum(vehicleCategories),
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
    status: values.status,
    category: values.category,
  };
}

export function toFormValues(vehicle?: Vehicle | null): VehicleFormValues {
  return {
    licensePlate: vehicle?.licensePlate ?? '',
    brand: vehicle?.brand ?? '',
    model: vehicle?.model ?? '',
    year: vehicle ? String(vehicle.year) : '',
    dailyRate: vehicle ? String(vehicle.dailyRate / 100) : '',
    status: vehicle?.status ?? 'AVAILABLE',
    category: vehicle?.category ?? 'SEDAN',
  };
}

export const vehicleStatusOptions: {
  value: VehicleStatus | 'ALL';
  label: string;
}[] = [
  { value: 'ALL', label: 'All' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'RENTED', label: 'Rented' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
];
