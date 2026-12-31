import {
  useContracts,
  useReservations,
  useClients,
  useVehicles,
} from '@rentflow/client';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { monthlyRevenue, rentalRevenue } from './rental-revenue.js';

export function useDashboard() {
  const { i18n } = useTranslation();
  const vehicles = useVehicles();
  const reservations = useReservations();
  const contracts = useContracts();
  const users = useClients();

  const isLoading =
    vehicles.isLoading ||
    reservations.isLoading ||
    contracts.isLoading ||
    users.isLoading;
  const error =
    vehicles.error ?? reservations.error ?? contracts.error ?? users.error;

  const locale = i18n.language.startsWith('en') ? 'en-US' : 'es-MX';

  const metrics = useMemo(() => {
    if (
      !vehicles.data ||
      !reservations.data ||
      !contracts.data ||
      !users.data
    ) {
      return null;
    }
    const available = vehicles.data.filter(
      (vehicle) => vehicle.status === 'AVAILABLE',
    ).length;
    const rented = vehicles.data.filter(
      (vehicle) => vehicle.status === 'RENTED',
    ).length;
    const maintenance = vehicles.data.filter(
      (vehicle) => vehicle.status === 'MAINTENANCE',
    ).length;
    const pending = reservations.data.filter(
      (reservation) => reservation.status === 'PENDING',
    ).length;
    const names = new Map(users.data.map((user) => [user.id, user.fullName]));
    return {
      available,
      rented,
      maintenance,
      pending,
      total: vehicles.data.length,
      contractCount: contracts.data.length,
      revenue: rentalRevenue(reservations.data),
      revenueSeries: monthlyRevenue(reservations.data, locale),
      names,
      recent: reservations.data.slice(0, 6),
    };
  }, [contracts.data, locale, reservations.data, users.data, vehicles.data]);

  function refetch() {
    void vehicles.refetch();
    void reservations.refetch();
    void contracts.refetch();
    void users.refetch();
  }

  return { isLoading, error, refetch, metrics };
}
