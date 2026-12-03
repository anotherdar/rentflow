import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { api } from '@/lib/api.js';
import { queryKeys } from '@/lib/query-keys.js';

export function useDashboard() {
  const vehicles = useQuery({
    queryKey: queryKeys.vehicles(),
    queryFn: () => api.vehicles(),
  });
  const reservations = useQuery({
    queryKey: queryKeys.reservations(),
    queryFn: () => api.reservations(),
  });
  const contracts = useQuery({
    queryKey: queryKeys.contracts,
    queryFn: () => api.contracts(),
  });
  const users = useQuery({
    queryKey: queryKeys.users,
    queryFn: () => api.users(),
  });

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
