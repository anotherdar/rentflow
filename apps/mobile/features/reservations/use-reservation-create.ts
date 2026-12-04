import { ApiError, useCreateReservation } from '@rentflow/client';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { notify } from '@/components/toaster';
import { useReservationDraft } from '@/features/reservations/use-reservation-draft';

function createMessage(error: Error, t: (key: string) => string) {
  if (!(error instanceof ApiError)) return t('reservation.createFailed');
  if (error.code === 'VEHICLE_UNAVAILABLE') {
    return t('reservation.unavailable');
  }
  if (error.code === 'RESERVATION_OVERLAP') {
    return t('reservation.overlap');
  }
  if (error.code === 'VALIDATION_ERROR') {
    return t('reservation.invalidDate');
  }
  if (error.code === 'NOT_FOUND') return t('reservation.missing');
  return t('reservation.createFailed');
}

export function useReservationCreate(vehicleId: string, dailyRate: number) {
  const { t } = useTranslation();
  const draft = useReservationDraft(dailyRate);
  const create = useCreateReservation({
    onSuccess: () => {
      notify.success(t('reservation.created'));
      router.replace('/explore');
    },
    onError: (error: Error) => {
      const message = createMessage(error, t);
      if (
        error instanceof ApiError &&
        (error.code === 'RESERVATION_OVERLAP' ||
          error.code === 'VEHICLE_UNAVAILABLE')
      ) {
        notify.warning(message);
        return;
      }
      notify.error(message);
    },
  });

  return {
    ...draft,
    isPending: create.isPending,
    submit: () => {
      if (create.isPending) return;
      if (!draft.dates.ok) return;
      create.mutate({
        vehicleId,
        startDate: draft.startDate,
        endDate: draft.endDate,
      });
    },
  };
}
