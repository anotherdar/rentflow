import type { Reservation, ReservationStatus } from '@rentflow/shared';
import {
  useApproveReservation,
  useRejectReservation,
  useReservations,
  useSetReservationStatus,
  useUsers,
} from '@rentflow/client';
import { useMemo, useState } from 'react';

export function useReservationsPage() {
  const [status, setStatus] = useState<ReservationStatus | 'ALL'>('ALL');
  const [selected, setSelected] = useState<Reservation | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    kind: 'reject' | 'cancel';
    reservation: Reservation;
  } | null>(null);
  const reservations = useReservations(
    status === 'ALL' ? undefined : { status },
  );
  const users = useUsers();
  const names = useMemo(
    () => new Map((users.data ?? []).map((user) => [user.id, user])),
    [users.data],
  );
  const approve = useApproveReservation();
  const reject = useRejectReservation({
    onSuccess: () => {
      setPendingAction(null);
      setSelected(null);
    },
  });
  const updateStatus = useSetReservationStatus({
    onSuccess: (reservation) => {
      setPendingAction(null);
      setSelected(reservation.status === 'CANCELLED' ? null : reservation);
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
