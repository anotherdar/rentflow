import type { Currency } from '@rentflow/shared';

export const catalogCategories = ['all', 'sedan', 'suv', 'compact'] as const;

export type CatalogCategory = (typeof catalogCategories)[number];

export type CatalogVehicle = {
  id: string;
  name: string;
  year: number;
  category: Exclude<CatalogCategory, 'all'>;
  dailyRate: number;
  currency: Currency;
  plate: string;
};

export const catalogVehicles: CatalogVehicle[] = [
  {
    id: 'polestar-2',
    name: 'Polestar 2',
    year: 2025,
    category: 'sedan',
    dailyRate: 8900,
    currency: 'USD',
    plate: '7RF-9421',
  },
  {
    id: 'rivian-r1s',
    name: 'Rivian R1S',
    year: 2025,
    category: 'suv',
    dailyRate: 13500,
    currency: 'USD',
    plate: '8EV-3104',
  },
  {
    id: 'mini-cooper-se',
    name: 'MINI Cooper SE',
    year: 2025,
    category: 'compact',
    dailyRate: 6400,
    currency: 'USD',
    plate: '6MC-2088',
  },
  {
    id: 'bmw-330i',
    name: 'BMW 330i',
    year: 2024,
    category: 'sedan',
    dailyRate: 11200,
    currency: 'USD',
    plate: '4BM-3301',
  },
];

export function vehicleById(id: string | undefined) {
  const match = catalogVehicles.find((vehicle) => vehicle.id === id);
  if (match) return match;
  const fallback = catalogVehicles[0];
  if (!fallback) throw new Error('Catalog is empty');
  return fallback;
}
