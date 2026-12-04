import { ApiError, useCreateReservation } from '@rentflow/client';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
  const [formError, setFormError] = useState<string | null>(null);
  const create = useCreateReservation({
    onSuccess: () => {
      router.replace('/explore');
    },
    onError: (error: Error) => {
      setFormError(createMessage(error, t));
    },
  });

  return {
    ...draft,
    formError,
    isPending: create.isPending,
    submit: () => {
      if (create.isPending) return;
      if (!draft.dates.ok) {
        setFormError(null);
        return;
      }
      setFormError(null);
      create.mutate({
        vehicleId,
        startDate: draft.startDate,
        endDate: draft.endDate,
      });
    },
  };
}
