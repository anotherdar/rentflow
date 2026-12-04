import { router } from 'expo-router';
import { ScrollView, TextInput, View } from 'react-native';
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
import { catalogCategories } from '@/features/vehicles/placeholders';
import { useCatalog } from '@/features/vehicles/use-catalog';

export function CatalogScreen() {
  const { t } = useTranslation();
  const catalog = useCatalog();

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View className="gap-gutter-xl px-page-margin pb-gutter-xl pt-gutter-xl">
        <View className="gap-gutter-lg">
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
              {catalogCategories.map((category) => {
                const selected = catalog.category === category;
                return (
                  <StatePressable
                    key={category}
                    active={selected}
                    idleColor="#1E1E1E"
                    activeColor="#FFAA00"
                    onPress={() => catalog.setCategory(category)}
                    className="rounded-full border border-outline-variant px-gutter-lg py-gutter-sm"
                  >
                    <Text
                      className={
                        selected
                          ? 'font-headline text-label-md text-on-primary'
                          : 'font-label text-label-md text-on-surface-variant'
                      }
                    >
                      {t(`catalog.${category}`)}
                    </Text>
                  </StatePressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
        <View className="gap-gutter-lg">
          {catalog.vehicles.length === 0 ? (
            <Text className="font-body text-body-md text-on-surface-variant">
              {t('catalog.empty')}
            </Text>
          ) : (
            catalog.vehicles.map((vehicle) => (
              <FadeSurface key={vehicle.id} fill={false}>
                <Card className="gap-0 overflow-hidden rounded-md border-outline-variant bg-surface-container py-0 shadow-none">
                  <Skeleton className="h-44 w-full animate-none rounded-none bg-surface-container-high" />
                  <View className="gap-gutter-md p-gutter-lg">
                    <View className="flex-row items-start justify-between">
                      <View>
                        <Text className="font-title text-title-md text-on-surface">
                          {vehicle.name}
                        </Text>
                        <Text className="font-body text-body-sm text-on-surface-variant">
                          {vehicle.year} · {t(`catalog.${vehicle.category}`)}
                        </Text>
                      </View>
                      <Text className="font-title text-title-md text-on-surface">
                        {formatCents(vehicle.dailyRate)}
                        <Text className="font-body text-body-sm text-on-surface-variant">
                          {t('catalog.perDay')}
                        </Text>
                      </Text>
                    </View>
                    <PrimaryButton
                      label={t('catalog.rent')}
                      onPress={() =>
                        router.push(
                          `/reservations/create?vehicleId=${vehicle.id}`,
                        )
                      }
                    />
                  </View>
                </Card>
              </FadeSurface>
            ))
          )}
        </View>
      </View>
    </Screen>
  );
}
