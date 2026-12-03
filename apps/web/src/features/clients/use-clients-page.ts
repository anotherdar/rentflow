import type { ContractSummary, PublicUser } from '@rentflow/shared';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { api } from '@/lib/api.js';
import { queryKeys } from '@/lib/query-keys.js';

export function useClientsPage() {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<PublicUser | null>(null);
  const users = useQuery({
    queryKey: queryKeys.users,
    queryFn: () => api.users(),
  });
  const reservations = useQuery({
    queryKey: queryKeys.reservations(),
    queryFn: () => api.reservations(),
  });
  const contracts = useQuery({
    queryKey: queryKeys.contracts,
    queryFn: () => api.contracts(),
  });

  const clients = useMemo(
    () => (users.data ?? []).filter((user) => user.role === 'CLIENT'),
    [users.data],
  );
  const reservationById = useMemo(
    () => new Map((reservations.data ?? []).map((item) => [item.id, item])),
    [reservations.data],
  );
  const latestContract = useMemo(() => {
    const map = new Map<string, ContractSummary>();
    for (const contract of contracts.data ?? []) {
      const reservation = reservationById.get(contract.reservationId);
      if (!reservation) continue;
      const current = map.get(reservation.userId);
      if (!current || current.signedAt < contract.signedAt) {
        map.set(reservation.userId, contract);
      }
    }
    return map;
  }, [contracts.data, reservationById]);
  const rows = useMemo(() => {
    const rentalCountByClient = new Map<string, number>();
    for (const reservation of reservations.data ?? []) {
      rentalCountByClient.set(
        reservation.userId,
        (rentalCountByClient.get(reservation.userId) ?? 0) + 1,
      );
    }
    const needle = search.trim().toLowerCase();
    return clients
      .filter((client) => {
        if (!needle) return true;
        return `${client.fullName} ${client.email} ${client.phone ?? ''}`
          .toLowerCase()
          .includes(needle);
      })
      .map((client) => ({
        client,
        rentalCount: rentalCountByClient.get(client.id) ?? 0,
        verified: latestContract.has(client.id),
      }));
  }, [clients, latestContract, reservations.data, search]);
  const history = useMemo(
    () =>
      (reservations.data ?? []).filter(
        (reservation) => reservation.userId === selected?.id,
      ),
    [reservations.data, selected?.id],
  );
  const licenseContractId = useMemo(
    () => (selected ? latestContract.get(selected.id)?.id : undefined),
    [latestContract, selected],
  );
  const isLoading =
    users.isLoading || reservations.isLoading || contracts.isLoading;
  const error = users.error ?? reservations.error ?? contracts.error;

  function refetch() {
    void users.refetch();
    void reservations.refetch();
    void contracts.refetch();
  }

  function closeSelection() {
    setSelected(null);
  }

  return {
    search,
    setSearch,
    selected,
    setSelected,
    closeSelection,
    rows,
    history,
    licenseContractId,
    isLoading,
    error,
    refetch,
  };
}
