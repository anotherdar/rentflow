import type { AgencyListItem } from '@rentflow/shared';
import { useAgencies, useMediaUrl } from '@rentflow/client';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '@/components/brand-mark';
import { FadeSurface } from '@/components/motion/fade-surface';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { AgencyLogo } from '@/features/agencies/agency-logo';

export function AgenciesScreen() {
  const mediaUrl = useMediaUrl();
  const agencies = useAgencies();
  const refresh = () => {
    void agencies.refetch();
  };
  const refreshing = agencies.isRefetching && !agencies.isLoading;

  return (
    <Screen
      edges={['top', 'left', 'right']}
      tab="agencies"
      refreshing={refreshing}
      onRefresh={refresh}
      header={<AgenciesHeader />}
    >
      <View className="gap-gutter-md px-page-margin pb-gutter-xl">
        <AgenciesBody
          pending={agencies.isPending}
          error={agencies.isError}
          items={agencies.data ?? []}
          logoUrl={(url) => mediaUrl(url)}
          onRetry={refresh}
        />
      </View>
    </Screen>
  );
}

function AgenciesHeader() {
  const { t } = useTranslation();

  return (
    <View className="gap-gutter-lg bg-surface px-page-margin pb-gutter-lg pt-gutter-xl">
      <View className="flex-row items-center gap-gutter-sm">
        <BrandMark size="sm" />
        <Text className="font-display text-headline-md text-on-surface">
          RentFlow
        </Text>
      </View>
      <View>
        <Text className="font-display text-display-lg-mobile text-on-surface">
          {t('agencies.title')}
        </Text>
        <Text className="font-body text-body-md text-on-surface-variant">
          {t('agencies.subtitle')}
        </Text>
      </View>
    </View>
  );
}

function AgenciesBody({
  pending,
  error,
  items,
  logoUrl,
  onRetry,
}: {
  pending: boolean;
  error: boolean;
  items: AgencyListItem[];
  logoUrl: (url: string | null) => string | null;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  if (pending) {
    return (
      <View className="gap-gutter-md">
        <Skeleton className="h-20 w-full rounded-md bg-surface-container-high" />
        <Skeleton className="h-20 w-full rounded-md bg-surface-container-high" />
      </View>
    );
  }
  if (error) {
    return (
      <View className="gap-gutter-md">
        <Text className="font-body text-body-md text-on-surface-variant">
          {t('agencies.loadError')}
        </Text>
        <PrimaryButton
          icon="refresh"
          label={t('agencies.retry')}
          onPress={onRetry}
        />
      </View>
    );
  }
  if (items.length === 0) {
    return (
      <Text className="font-body text-body-md text-on-surface-variant">
        {t('agencies.empty')}
      </Text>
    );
  }
  return (
    <>
      {items.map((agency) => (
        <AgencyRow
          key={agency.id}
          agency={agency}
          logoUrl={logoUrl(agency.logoUrl)}
        />
      ))}
    </>
  );
}

function AgencyRow({
  agency,
  logoUrl,
}: {
  agency: AgencyListItem;
  logoUrl: string | null;
}) {
  return (
    <FadeSurface fill={false}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(`/agencies/${agency.slug}`)}
        className="flex-row items-center gap-gutter-md rounded-md border border-outline-variant bg-surface-container p-gutter-lg"
      >
        <AgencyLogo name={agency.name} logoUrl={logoUrl} size={48} />
        <View className="min-w-0 flex-1">
          <Text className="font-headline text-title-md text-on-surface">
            {agency.name}
          </Text>
          <Text className="font-body text-body-sm text-on-surface-variant">
            {agency.city}
          </Text>
        </View>
        <MaterialIcons name="chevron-right" size={22} color="#ADABAA" />
      </Pressable>
    </FadeSurface>
  );
}
