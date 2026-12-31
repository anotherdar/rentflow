import type { Reservation, ReservationStatus } from '@rentflow/shared';
import {
  useApproveReservation,
  useContracts,
  useRejectReservation,
  useReservations,
  useSetReservationStatus,
  useClients,
} from '@rentflow/client';
import { useMemo, useState } from 'react';
import { notify } from '@/components/toaster.js';
import i18n from '@/i18n/index.js';
import { errorMessage } from '@/lib/error-message.js';

export function useReservationsPage() {
  const [status, setStatus] = useState<ReservationStatus | 'ALL'>('ALL');
  const [selected, setSelected] = useState<Reservation | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    kind: 'approve' | 'reject' | 'cancel';
    reservation: Reservation;
  } | null>(null);
  const reservations = useReservations(
    status === 'ALL' ? undefined : { status },
  );
  const contracts = useContracts();
  const clients = useClients();
  const names = useMemo(
    () => new Map((clients.data ?? []).map((user) => [user.id, user])),
    [clients.data],
  );
  const signedReservationIds = useMemo(
    () => new Set((contracts.data ?? []).map((row) => row.reservationId)),
    [contracts.data],
  );
  const approve = useApproveReservation({
    onSuccess: () => {
      notify.success(i18n.t('toast.reservationApproved'));
      setPendingAction(null);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.actionFailed'), {
        description: errorMessage(error),
      }),
  });
  const reject = useRejectReservation({
    onSuccess: () => {
      notify.success(i18n.t('toast.reservationRejected'));
      setPendingAction(null);
      setSelected(null);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.actionFailed'), {
        description: errorMessage(error),
      }),
  });
  const updateStatus = useSetReservationStatus({
    onSuccess: (reservation) => {
      notify.success(
        i18n.t(
          reservation.status === 'CANCELLED'
            ? 'toast.reservationCancelled'
            : 'toast.reservationUpdated',
        ),
      );
      setPendingAction(null);
      setSelected(reservation.status === 'CANCELLED' ? null : reservation);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.actionFailed'), {
        description: errorMessage(error),
      }),
  });

  const error = reservations.error ?? clients.error ?? contracts.error;
  const rows = reservations.data ?? [];

  function refetch() {
    void reservations.refetch();
    void clients.refetch();
    void contracts.refetch();
  }

  function requestApprove(reservation: Reservation) {
    approve.reset();
    setPendingAction({ kind: 'approve', reservation });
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
    if (pendingAction.kind === 'approve') {
      approve.mutate(pendingAction.reservation.id);
      return;
    }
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
    signedReservationIds,
    reservations,
    clients,
    contracts,
    approve,
    reject,
    updateStatus,
    error,
    rows,
    refetch,
    requestApprove,
    requestReject,
    onDetailOpenChange,
    onStatus,
    onPendingOpenChange,
    confirmPending,
  };
}
