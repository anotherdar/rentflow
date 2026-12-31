import type { VehicleCatalogItem } from '@rentflow/shared';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '@/components/brand-mark';
import { FadeSurface } from '@/components/motion/fade-surface';
import { StatePressable } from '@/components/motion/state-pressable';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { formatCents } from '@/features/reservations/use-reservation-draft';
import { catalogDealRate } from '@/features/vehicles/deal-price';
import { useCatalog } from '@/features/vehicles/use-catalog';
import { registerTabScroll } from '@/lib/tab-scroll';

export function CatalogScreen() {
  const catalog = useCatalog();
  const listRef = useRef<FlatList<VehicleCatalogItem>>(null);

  useEffect(() => {
    return registerTabScroll('explore', () => {
      listRef.current?.scrollToOffset({ offset: 0, animated: true });
    });
  }, []);

  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [catalog.filterKey]);

  return (
    <Screen
      edges={['top', 'left', 'right']}
      scroll={false}
      header={<CatalogHeader catalog={catalog} />}
    >
      <FlatList
        ref={listRef}
        className="flex-1"
        data={catalog.vehicles}
        keyExtractor={(vehicle) => vehicle.id}
        contentContainerClassName="gap-gutter-lg px-page-margin pb-gutter-xl"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={catalog.refreshing}
            onRefresh={catalog.refresh}
            tintColor="#ADABAA"
            colors={['#ADABAA']}
          />
        }
        onEndReached={catalog.loadMore}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={<CatalogStatus catalog={catalog} />}
        ListFooterComponent={
          catalog.loadingMore ? (
            <ActivityIndicator color="#ADABAA" />
          ) : undefined
        }
        renderItem={({ item }) => (
          <VehicleCard
            vehicle={item}
            imageUrl={catalog.imageUrl(item.imageUrl)}
            logoUrl={catalog.imageUrl(item.agencyLogoUrl)}
          />
        )}
      />
    </Screen>
  );
}

function CatalogHeader({
  catalog,
}: {
  catalog: ReturnType<typeof useCatalog>;
}) {
  const { t } = useTranslation();

  return (
    <View className="gap-gutter-lg bg-surface px-page-margin pb-gutter-lg pt-gutter-xl">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-gutter-sm">
          <BrandMark size="sm" />
          <Text className="font-display text-headline-md text-on-surface">
            RentFlow
          </Text>
        </View>
        <Text className="font-label text-label-md text-on-surface-variant">
          {t('catalog.city')}
        </Text>
      </View>
      <View className="justify-center">
        <View className="absolute left-gutter-lg z-10">
          <MaterialIcons name="search" size={20} color="#ADABAA" />
        </View>
        <TextInput
          value={catalog.query}
          onChangeText={catalog.setQuery}
          placeholder={t('catalog.search')}
          placeholderTextColor="#ADABAA"
          accessibilityLabel={t('catalog.searchLabel')}
          className="rounded-md border border-outline-variant bg-surface-container py-gutter-md pl-11 pr-gutter-lg font-body text-body-md text-on-surface"
        />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityLabel={t('catalog.categories')}
      >
        <View className="flex-row gap-gutter-sm">
          <CategoryChip
            label={t('catalog.all')}
            selected={catalog.category === null}
            onPress={() => catalog.setCategory(null)}
          />
          {catalog.categories.map((category) => (
            <CategoryChip
              key={category.id}
              label={category.name}
              selected={catalog.category === category.name}
              onPress={() => catalog.setCategory(category.name)}
            />
          ))}
        </View>
      </ScrollView>
      {catalog.categoriesError ? (
        <Text className="font-body text-body-sm text-error">
          {t('catalog.categoriesError')}
        </Text>
      ) : null}
    </View>
  );
}

function CategoryChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <StatePressable
      active={selected}
      idleColor="#1E1E1E"
      activeColor="#FFAA00"
      onPress={onPress}
      className="rounded-full border border-outline-variant px-gutter-lg py-gutter-sm"
    >
      <Text
        className={
          selected
            ? 'font-headline text-label-md text-on-primary'
            : 'font-label text-label-md text-on-surface-variant'
        }
      >
        {label}
      </Text>
    </StatePressable>
  );
}

function CatalogStatus({
  catalog,
}: {
  catalog: ReturnType<typeof useCatalog>;
}) {
  const { t } = useTranslation();
  if (catalog.pending) {
    return (
      <View className="gap-gutter-lg">
        <Skeleton className="h-44 w-full rounded-md bg-surface-container-high" />
        <Skeleton className="h-44 w-full rounded-md bg-surface-container-high" />
      </View>
    );
  }
  if (catalog.error) {
    return (
      <View className="gap-gutter-md">
        <Text className="font-body text-body-md text-on-surface-variant">
          {t('catalog.loadError')}
        </Text>
        <PrimaryButton
          icon="refresh"
          label={t('catalog.retry')}
          onPress={catalog.refresh}
        />
      </View>
    );
  }
  return (
    <Text className="font-body text-body-md text-on-surface-variant">
      {t('catalog.empty')}
    </Text>
  );
}

function VehicleCard({
  vehicle,
  imageUrl,
  logoUrl,
}: {
  vehicle: VehicleCatalogItem;
  imageUrl: string | null;
  logoUrl: string | null;
}) {
  const { t } = useTranslation();

  return (
    <FadeSurface fill={false}>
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
        <View className="gap-gutter-md p-gutter-lg">
          <View className="flex-row items-start justify-between">
            <View className="flex-1 pr-gutter-md">
              <Text className="font-title text-title-md text-on-surface">
                {vehicle.brand} {vehicle.model}
              </Text>
              <Text className="font-body text-body-sm text-on-surface-variant">
                {vehicle.year} · {vehicle.categoryName}
              </Text>
              <View className="mt-gutter-xs flex-row items-center gap-gutter-sm">
                {logoUrl ? (
                  <Image
                    accessibilityIgnoresInvertColors
                    accessibilityLabel={t('catalog.agency')}
                    source={{ uri: logoUrl }}
                    resizeMode="cover"
                    style={{ width: 20, height: 20, borderRadius: 4 }}
                  />
                ) : null}
                <Text className="font-body text-body-sm text-on-surface-variant">
                  {vehicle.agencyName}
                </Text>
              </View>
            </View>
            <Text className="font-title text-title-md text-on-surface">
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
          <PrimaryButton
            icon="directions-car"
            label={t('catalog.rent')}
            onPress={() =>
              router.push(`/reservations/create?vehicleId=${vehicle.id}`)
            }
          />
        </View>
      </Card>
    </FadeSurface>
  );
}
