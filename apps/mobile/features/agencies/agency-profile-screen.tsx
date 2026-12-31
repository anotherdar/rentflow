import type { AgencyProfile, VehicleCatalogItem } from '@rentflow/shared';
import { useAgency, useMediaUrl } from '@rentflow/client';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { FadeSurface } from '@/components/motion/fade-surface';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { AgencyLogo } from '@/features/agencies/agency-logo';
import { useAgencyCars } from '@/features/agencies/use-agency-cars';
import { formatCents } from '@/features/reservations/use-reservation-draft';
import { catalogDealRate } from '@/features/vehicles/deal-price';

function slugParam(value: string | string[] | undefined) {
  if (typeof value === 'string' && value) return value;
  if (Array.isArray(value) && value[0]) return value[0];
  return undefined;
}

export function AgencyProfileScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ slug?: string }>();
  const slug = slugParam(params.slug);
  const agency = useAgency(slug);
  const cars = useAgencyCars(slug);
  const mediaUrl = useMediaUrl();
  const header = (
    <AgencyHeader title={agency.data?.name ?? t('agencies.title')} />
  );

  if (!slug || agency.isError) {
    return (
      <Screen header={header}>
        <View className="gap-gutter-md px-page-margin py-gutter-xl">
          <Text className="font-body text-body-md text-on-surface-variant">
            {t('agency.missing')}
          </Text>
          <PrimaryButton
            icon="refresh"
            label={t('agency.retry')}
            onPress={() => {
              void agency.refetch();
            }}
          />
        </View>
      </Screen>
    );
  }

  if (!agency.data) {
    return (
      <Screen header={header}>
        <View className="gap-gutter-md px-page-margin py-gutter-xl">
          <Skeleton className="h-20 w-20 self-center rounded-md bg-surface-container-high" />
          <Skeleton className="h-28 w-full rounded-md bg-surface-container-high" />
        </View>
      </Screen>
    );
  }

  return (
    <Screen header={header} scroll={false}>
      <FlatList
        className="flex-1"
        data={cars.vehicles}
        keyExtractor={(vehicle) => vehicle.id}
        contentContainerClassName="gap-gutter-md px-page-margin pb-gutter-xl"
        onEndReached={cars.loadMore}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <AgencyDetails
            agency={agency.data}
            logoUrl={mediaUrl(agency.data.logoUrl)}
          />
        }
        ListEmptyComponent={<CarsStatus cars={cars} />}
        ListFooterComponent={
          cars.loadingMore ? <ActivityIndicator color="#ADABAA" /> : undefined
        }
        renderItem={({ item }) => (
          <AgencyCarCard
            vehicle={item}
            imageUrl={cars.imageUrl(item.imageUrl)}
          />
        )}
      />
    </Screen>
  );
}

function AgencyHeader({ title }: { title: string }) {
  const { t } = useTranslation();

  return (
    <View className="bg-surface px-page-margin pb-gutter-md pt-gutter-xl">
      <View className="flex-row items-center gap-gutter-md">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('agency.back')}
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded border border-outline-variant bg-surface-container"
        >
          <MaterialIcons name="arrow-back" size={22} color="#FFFFFF" />
        </Pressable>
        <Text className="font-display text-headline-md text-on-surface">
          {title}
        </Text>
      </View>
    </View>
  );
}

function AgencyDetails({
  agency,
  logoUrl,
}: {
  agency: AgencyProfile;
  logoUrl: string | null;
}) {
  const { t } = useTranslation();

  return (
    <View className="gap-gutter-xl pb-gutter-md">
      <View className="items-center gap-gutter-md">
        <AgencyLogo name={agency.name} logoUrl={logoUrl} size={80} />
        <View className="items-center gap-gutter-xs">
          <Text className="font-display text-headline-lg text-on-surface">
            {agency.name}
          </Text>
          <Text className="font-mono text-mono-md text-on-surface-variant">
            {agency.slug}
          </Text>
        </View>
      </View>
      <View className="gap-gutter-sm">
        <Text className="px-gutter-xs font-label text-label-md text-on-surface-variant">
          {t('agency.details')}
        </Text>
        <Card className="gap-0 rounded-md border-surface-container-high bg-surface-container py-0 shadow-none">
          <DetailRow label={t('agency.phone')} value={agency.phone} mono />
          <Separator className="bg-surface-container-high" />
          <DetailRow label={t('agency.email')} value={agency.email} />
          <Separator className="bg-surface-container-high" />
          <DetailRow label={t('agency.address')} value={agency.address} />
          <Separator className="bg-surface-container-high" />
          <DetailRow label={t('agency.city')} value={agency.city} />
          <Separator className="bg-surface-container-high" />
          <DetailRow label={t('agency.hours')} value={agency.hours} />
        </Card>
      </View>
      <Text className="font-headline text-title-md text-on-surface">
        {t('agency.cars')}
      </Text>
    </View>
  );
}

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <View className="flex-row items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md">
      <Text className="font-body text-body-md text-on-surface-variant">
        {label}
      </Text>
      <Text
        className={
          mono
            ? 'max-w-[60%] text-right font-mono text-mono-md text-on-surface'
            : 'max-w-[60%] text-right font-title text-title-md text-on-surface'
        }
      >
        {value}
      </Text>
    </View>
  );
}

function CarsStatus({ cars }: { cars: ReturnType<typeof useAgencyCars> }) {
  const { t } = useTranslation();
  if (cars.pending) {
    return (
      <View className="gap-gutter-md">
        <Skeleton className="h-44 w-full rounded-md bg-surface-container-high" />
        <Skeleton className="h-44 w-full rounded-md bg-surface-container-high" />
      </View>
    );
  }
  if (cars.error) {
    return (
      <View className="gap-gutter-md">
        <Text className="font-body text-body-md text-on-surface-variant">
          {t('agency.carsError')}
        </Text>
        <PrimaryButton
          icon="refresh"
          label={t('agency.retry')}
          onPress={cars.refresh}
        />
      </View>
    );
  }
  return (
    <Text className="font-body text-body-md text-on-surface-variant">
      {t('agency.carsEmpty')}
    </Text>
  );
}

function AgencyCarCard({
  vehicle,
  imageUrl,
}: {
  vehicle: VehicleCatalogItem;
  imageUrl: string | null;
}) {
  const { t } = useTranslation();

  return (
    <FadeSurface fill={false}>
      <Pressable
        accessibilityRole="button"
        onPress={() =>
          router.push(`/reservations/create?vehicleId=${vehicle.id}`)
        }
      >
        <Card className="gap-0 overflow-hidden rounded-md border-outline-variant bg-surface-container py-0 shadow-none">
          {imageUrl ? (
            <Image
              accessibilityIgnoresInvertColors
              source={{ uri: imageUrl }}
              resizeMode="cover"
              style={{ width: '100%', height: 176 }}
            />
          ) : (
            <View className="h-44 w-full items-center justify-center bg-surface-container-high">
              <MaterialIcons name="directions-car" size={40} color="#ADABAA" />
            </View>
          )}
          <View className="gap-gutter-xs p-gutter-lg">
            <Text className="font-headline text-title-md text-on-surface">
              {vehicle.brand} {vehicle.model}
            </Text>
            <Text className="font-body text-body-sm text-on-surface-variant">
              {vehicle.year} · {vehicle.categoryName}
            </Text>
            <Text className="font-headline text-title-md text-on-surface">
              {formatCents(catalogDealRate(vehicle) ?? vehicle.dailyRate)}
              <Text className="font-body text-body-sm text-on-surface-variant">
                {t('catalog.perDay')}
              </Text>
              {catalogDealRate(vehicle) != null ? (
                <Text className="font-body text-body-sm text-on-surface-variant">
                  {' '}
                  {t('catalog.was', { price: formatCents(vehicle.dailyRate) })}
                </Text>
              ) : null}
            </Text>
          </View>
        </Card>
      </Pressable>
    </FadeSurface>
  );
}
