import { calculateTotalCost, type Vehicle } from '@rentflow/shared';
import { useAgencies, useMediaUrl, useVehicle } from '@rentflow/client';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Image, Pressable, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { formatCents } from '@/features/reservations/use-reservation-draft';
import { useReservationCreate } from '@/features/reservations/use-reservation-create';
import { bookingDealRate, catalogDealRate } from '@/features/vehicles/deal-price';

function vehicleParam(value: string | string[] | undefined) {
  if (typeof value === 'string' && value) return value;
  if (Array.isArray(value) && value[0]) return value[0];
  return undefined;
}

export function ReservationScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id?: string; vehicleId?: string }>();
  const vehicleId = vehicleParam(params.vehicleId) ?? vehicleParam(params.id);
  const vehicle = useVehicle(vehicleId);
  const header = <ReservationHeader />;

  if (!vehicleId || vehicle.isError) {
    return (
      <Screen header={header}>
        <View className="px-page-margin py-gutter-xl">
          <Text className="font-body text-body-md text-on-surface-variant">
            {t('reservation.missing')}
          </Text>
        </View>
      </Screen>
    );
  }

  if (!vehicle.data) {
    return (
      <Screen header={header}>
        <View className="px-page-margin py-gutter-xl">
          <Skeleton className="h-28 w-full rounded-md bg-surface-container-high" />
        </View>
      </Screen>
    );
  }

  return (
    <Screen header={header}>
      <ReservationBody vehicle={vehicle.data} />
    </Screen>
  );
}

function ReservationHeader() {
  const { t } = useTranslation();

  return (
    <View className="bg-surface px-page-margin pb-gutter-md pt-gutter-xl">
      <View className="flex-row items-center gap-gutter-md">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('reservation.back')}
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded border border-outline-variant bg-surface-container"
        >
          <MaterialIcons name="arrow-back" size={22} color="#FFFFFF" />
        </Pressable>
        <Text className="font-display text-headline-md text-on-surface">
          {t('reservation.title')}
        </Text>
      </View>
    </View>
  );
}

function ReservationBody({ vehicle }: { vehicle: Vehicle }) {
  const { t } = useTranslation();
  const mediaUrl = useMediaUrl();
  const imageUrl = mediaUrl(vehicle.imageUrl);
  const agencies = useAgencies();
  const agency = agencies.data?.find((row) => row.id === vehicle.agencyId);
  const draft = useReservationCreate(vehicle.id, vehicle.dailyRate);
  const days = draft.dates.ok ? draft.dates.days : 0;
  const dailyRate = bookingDealRate(vehicle, draft.startDate);
  const rate = formatCents(dailyRate);
  const total = draft.dates.ok ? calculateTotalCost(dailyRate, days) : null;
  const listedDeal = catalogDealRate(vehicle);

  return (
    <View className="flex-1 justify-between gap-gutter-xl px-page-margin py-gutter-xl">
      <View className="gap-gutter-xl">
        <Card className="flex-row items-center gap-gutter-md rounded-md border-outline-variant bg-surface-container p-gutter-md py-gutter-md shadow-none">
          {imageUrl ? (
            <Image
              accessibilityIgnoresInvertColors
              source={{ uri: imageUrl }}
              resizeMode="cover"
              style={{ width: 112, height: 80, borderRadius: 4 }}
            />
          ) : (
            <View className="h-20 w-28 items-center justify-center rounded bg-surface-container-high">
              <MaterialIcons name="directions-car" size={28} color="#ADABAA" />
            </View>
          )}
          <View className="flex-1 gap-gutter-xs">
            <Text className="font-title text-title-md text-on-surface">
              {vehicle.brand} {vehicle.model}
            </Text>
            <Text className="font-body text-body-sm text-on-surface-variant">
              {vehicle.year}
            </Text>
            {agency ? (
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push(`/agencies/${agency.slug}`)}
              >
                <Text className="font-body text-body-sm text-primary">
                  {agency.name}
                </Text>
              </Pressable>
            ) : null}
            <Text className="font-title text-title-md text-primary">
              {formatCents(listedDeal ?? vehicle.dailyRate)}
              <Text className="font-body text-body-sm text-on-surface-variant">
                {t('catalog.perDay')}
              </Text>
              {listedDeal != null ? (
                <Text className="font-body text-body-sm text-on-surface-variant">
                  {' '}
                  {t('catalog.was', { price: formatCents(vehicle.dailyRate) })}
                </Text>
              ) : null}
            </Text>
          </View>
        </Card>
        <View className="gap-gutter-md">
          <Text className="font-title text-title-md text-on-surface">
            {t('reservation.dates')}
          </Text>
          <View className="flex-row gap-gutter-md">
            <DateField
              label={t('reservation.start')}
              value={draft.startDate}
              onChangeText={draft.setStartDate}
            />
            <DateField
              label={t('reservation.end')}
              value={draft.endDate}
              onChangeText={draft.setEndDate}
            />
          </View>
          <DateError reason={draft.dates.ok ? null : draft.dates.reason} />
        </View>
        <View className="gap-gutter-md">
          <Text className="font-title text-title-md text-on-surface">
            {t('reservation.breakdown')}
          </Text>
          <Card className="gap-gutter-md rounded-md border-outline-variant bg-surface-container p-gutter-lg py-gutter-lg shadow-none">
            <CostRow label={t('reservation.dailyRate')} value={rate} />
            <CostRow
              label={t('reservation.duration')}
              value={t('reservation.days', { count: days })}
            />
            <CostRow
              label={t('reservation.formula', { count: days, rate })}
              value={total === null ? '—' : formatCents(total)}
            />
            <View className="flex-row items-center justify-between border-t border-outline-variant pt-gutter-md">
              <Text className="font-title text-title-md text-on-surface">
                {t('reservation.total')}
              </Text>
              <Text className="font-headline text-headline-md text-primary">
                {total === null ? '—' : formatCents(total)}
              </Text>
            </View>
          </Card>
        </View>
      </View>
      <View className="gap-gutter-md pb-gutter-md">
        <PrimaryButton
          icon="check"
          label={
            draft.isPending
              ? t('reservation.submitting')
              : t('reservation.confirm')
          }
          onPress={draft.submit}
        />
      </View>
    </View>
  );
}

function DateField({
  label,
  value,
  onChangeText,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
}) {
  return (
    <View className="flex-1 gap-gutter-xs">
      <Label className="font-label text-label-md text-on-surface-variant">
        {label}
      </Label>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        autoCapitalize="none"
        className="rounded border border-outline-variant bg-surface-container px-gutter-md py-gutter-md font-mono text-mono-md text-on-surface"
      />
    </View>
  );
}

function CostRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between gap-gutter-sm">
      <Text className="font-body text-body-md text-on-surface-variant">
        {label}
      </Text>
      <Text className="font-mono text-mono-md text-on-surface">{value}</Text>
    </View>
  );
}

function DateError({
  reason,
}: {
  reason: 'INVALID_DATE' | 'END_NOT_AFTER_START' | 'START_IN_PAST' | null;
}) {
  const { t } = useTranslation();
  if (!reason) return null;
  if (reason === 'START_IN_PAST') {
    return (
      <Text className="font-body text-body-sm text-error">
        {t('reservation.startPast')}
      </Text>
    );
  }
  if (reason === 'END_NOT_AFTER_START') {
    return (
      <Text className="font-body text-body-sm text-error">
        {t('reservation.endAfter')}
      </Text>
    );
  }
  return (
    <Text className="font-body text-body-sm text-error">
      {t('reservation.invalidDate')}
    </Text>
  );
}
