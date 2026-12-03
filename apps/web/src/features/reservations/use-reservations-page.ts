import type { Reservation, ReservationStatus } from '@rentflow/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { api } from '@/lib/api.js';
import { queryKeys } from '@/lib/query-keys.js';

export function useReservationsPage() {
  const [status, setStatus] = useState<ReservationStatus | 'ALL'>('ALL');
  const [selected, setSelected] = useState<Reservation | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    kind: 'reject' | 'cancel';
    reservation: Reservation;
  } | null>(null);
  const queryClient = useQueryClient();
  const reservations = useQuery({
    queryKey: queryKeys.reservations(status === 'ALL' ? undefined : status),
    queryFn: () => api.reservations(status === 'ALL' ? undefined : { status }),
  });
  const users = useQuery({
    queryKey: queryKeys.users,
    queryFn: () => api.users(),
  });
  const names = useMemo(
    () => new Map((users.data ?? []).map((user) => [user.id, user])),
    [users.data],
  );

  async function invalidate() {
    await queryClient.invalidateQueries({ queryKey: ['reservations'] });
  }

  const approve = useMutation({
    mutationFn: (id: string) => api.approveReservation(id),
    onSuccess: invalidate,
  });
  const reject = useMutation({
    mutationFn: (id: string) => api.rejectReservation(id),
    onSuccess: async () => {
      setPendingAction(null);
      setSelected(null);
      await invalidate();
    },
  });
  const updateStatus = useMutation({
    mutationFn: (input: {
      id: string;
      status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
    }) => api.setReservationStatus(input.id, input.status),
    onSuccess: async (reservation) => {
      setPendingAction(null);
      setSelected(reservation.status === 'CANCELLED' ? null : reservation);
      await invalidate();
    },
  });

  const error = reservations.error ?? users.error;
  const rows = reservations.data ?? [];

  function refetch() {
    void reservations.refetch();
    void users.refetch();
  }

  function approveReservation(id: string) {
    approve.mutate(id);
  }

  function requestReject(reservation: Reservation) {
    reject.reset();
    setPendingAction({ kind: 'reject', reservation });
  }

  function onDetailOpenChange(open: boolean) {
    if (!open) setSelected(null);
  }

  function onStatus(next: 'ACTIVE' | 'COMPLETED' | 'CANCELLED') {
    if (!selected) return;
    if (next === 'CANCELLED') {
      updateStatus.reset();
      setPendingAction({ kind: 'cancel', reservation: selected });
      return;
    }
    updateStatus.mutate({ id: selected.id, status: next });
  }

  function onPendingOpenChange(open: boolean) {
    if (!open) setPendingAction(null);
  }

  function confirmPending() {
    if (!pendingAction) return;
    if (pendingAction.kind === 'reject') {
      reject.mutate(pendingAction.reservation.id);
      return;
    }
    updateStatus.mutate({
      id: pendingAction.reservation.id,
      status: 'CANCELLED',
    });
  }

  return {
    status,
    setStatus,
    selected,
    setSelected,
    pendingAction,
    names,
    reservations,
    users,
    approve,
    reject,
    updateStatus,
    error,
    rows,
    refetch,
    approveReservation,
    requestReject,
    onDetailOpenChange,
    onStatus,
    onPendingOpenChange,
    confirmPending,
  };
}
