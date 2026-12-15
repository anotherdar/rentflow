import {
  ApiError,
  useCreateContract,
  useMe,
  useRentalTerms,
  useReservations,
} from '@rentflow/client';
import type { UploadFile } from '@rentflow/client';
import { File as ExpoFile } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SignatureInkHandle } from 'react-native-signature-ink';
import { notify } from '@/components/toaster';
import { useLocale } from '@/lib/store/session';

function formatRange(start: string, end: string, language: string) {
  const locale = language.startsWith('en') ? 'en-US' : 'es-MX';
  const format = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const startDate =
    start.length === 10 ? new Date(`${start}T00:00:00Z`) : new Date(start);
  const endDate =
    end.length === 10 ? new Date(`${end}T00:00:00Z`) : new Date(end);
  return `${format.format(startDate)} – ${format.format(endDate)}`;
}

function signMessage(error: Error, t: (key: string) => string) {
  if (!(error instanceof ApiError)) return t('contract.signFailed');
  if (error.code === 'RESERVATION_NOT_APPROVED') {
    return t('contract.notApproved');
  }
  if (error.code === 'CONTRACT_EXISTS') return t('contract.exists');
  if (error.code === 'VALIDATION_ERROR') return t('contract.invalidUpload');
  return t('contract.signFailed');
}

function licenseName(asset: ImagePicker.ImagePickerAsset) {
  if (asset.fileName) return asset.fileName;
  if (asset.mimeType === 'image/png') return 'license.png';
  if (asset.mimeType === 'image/webp') return 'license.webp';
  return 'license.jpg';
}

export function useContractSign(reservationId: string | undefined) {
  const { t } = useTranslation();
  const locale = useLocale();
  const signatureRef = useRef<SignatureInkHandle>(null);
  const [license, setLicense] = useState<UploadFile | null>(null);
  const [licenseLabel, setLicenseLabel] = useState<string | null>(null);
  const [hasInk, setHasInk] = useState(false);
  const me = useMe();
  const reservations = useReservations();
  const terms = useRentalTerms();
  const hasProfileLicense = Boolean(me.data?.documentUrl);
  const create = useCreateContract({
    onSuccess: () => {
      notify.success(t('contract.signed'), {
        description: t('contract.signedBody'),
      });
      router.replace('/contracts');
    },
    onError: (error: Error) => {
      notify.error(signMessage(error, t));
    },
  });

  const reservation = useMemo(() => {
    if (!reservationId) return undefined;
    const list = Array.isArray(reservations.data) ? reservations.data : [];
    return list.find((row) => row.id === reservationId);
  }, [reservationId, reservations.data]);

  const dates = reservation
    ? formatRange(reservation.startDate, reservation.endDate, locale)
    : null;

  let termsBody: string | null = null;
  if (terms.data) {
    if (dates) {
      termsBody = terms.data.body.replaceAll('{{dates}}', dates);
    } else {
      termsBody = terms.data.body;
    }
  }

  async function pickLicense(source: 'camera' | 'library') {
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      notify.error(t('contract.permissionDenied'));
      return;
    }
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            quality: 0.85,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.85,
          });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setLicense(new ExpoFile(asset.uri));
    setLicenseLabel(licenseName(asset));
  }

  return {
    signatureRef,
    reservation,
    termsBody,
    hasProfileLicense,
    licenseLabel,
    hasInk,
    isLoading: me.isLoading || reservations.isLoading || terms.isLoading,
    isError:
      me.isError ||
      reservations.isError ||
      terms.isError ||
      (!reservations.isLoading && !reservation) ||
      (!terms.isLoading && !terms.data),
    isPending: create.isPending,
    setHasInk,
    clearSignature: () => {
      signatureRef.current?.clear();
      setHasInk(false);
    },
    pickLicense: (source: 'camera' | 'library') => {
      void pickLicense(source);
    },
    submit: async () => {
      if (!reservationId || create.isPending) return;
      if (!hasProfileLicense && !license) {
        notify.warning(t('contract.licenseRequired'));
        return;
      }
      const empty = await signatureRef.current?.isEmpty();
      if (empty !== false) {
        notify.warning(t('contract.signatureRequired'));
        return;
      }
      const uri = await signatureRef.current?.toFile({
        format: 'png',
        trim: true,
      });
      if (!uri) {
        notify.warning(t('contract.signatureRequired'));
        return;
      }
      create.mutate({
        reservationId,
        driverLicense: hasProfileLicense ? undefined : (license ?? undefined),
        signature: new ExpoFile(uri),
      });
    },
    refetch: () => {
      void me.refetch();
      void reservations.refetch();
      void terms.refetch();
    },
  };
}
