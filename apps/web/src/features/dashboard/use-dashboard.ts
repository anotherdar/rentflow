import {
  useContracts,
  useReservations,
  useUsers,
  useVehicles,
} from '@rentflow/client';
import { useMemo } from 'react';

export function useDashboard() {
  const vehicles = useVehicles();
  const reservations = useReservations();
  const contracts = useContracts();
  const users = useUsers();

  const isLoading =
    vehicles.isLoading ||
    reservations.isLoading ||
    contracts.isLoading ||
    users.isLoading;
  const error =
    vehicles.error ?? reservations.error ?? contracts.error ?? users.error;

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
      names,
      recent: reservations.data.slice(0, 6),
    };
  }, [contracts.data, reservations.data, users.data, vehicles.data]);

  function refetch() {
    void vehicles.refetch();
    void reservations.refetch();
    void contracts.refetch();
    void users.refetch();
  }

  return { isLoading, error, refetch, metrics };
}
