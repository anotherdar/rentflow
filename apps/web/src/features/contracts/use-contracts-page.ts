import { useClients, useContracts, useReservations } from '@rentflow/client';
import { useMemo, useState } from 'react';

export function useContractsPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const contracts = useContracts();
  const reservations = useReservations();
  const users = useClients();

  const reservationById = useMemo(
    () => new Map((reservations.data ?? []).map((item) => [item.id, item])),
    [reservations.data],
  );
  const userById = useMemo(
    () => new Map((users.data ?? []).map((user) => [user.id, user])),
    [users.data],
  );

  const isLoading =
    contracts.isLoading || reservations.isLoading || users.isLoading;
  const error = contracts.error ?? reservations.error ?? users.error;
  const rows = useMemo(() => contracts.data ?? [], [contracts.data]);
  const activeId = selectedId ?? rows[0]?.id ?? null;
  const active = useMemo(() => {
    const summary = rows.find((contract) => contract.id === activeId);
    const reservation = summary
      ? reservationById.get(summary.reservationId)
      : undefined;
    const client = reservation ? userById.get(reservation.userId) : undefined;
    return { summary, reservation, client };
  }, [activeId, reservationById, rows, userById]);

  function refetch() {
    void contracts.refetch();
    void reservations.refetch();
    void users.refetch();
  }

  return {
    setSelectedId,
    reservationById,
    userById,
    isLoading,
    error,
    rows,
    activeId,
    active,
    refetch,
  };
}
