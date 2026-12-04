import type { ReservationStatus } from '@rentflow/shared';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import type { ContractRow } from '@/features/contracts/contract-rows';
import { useContractsScreen } from '@/features/contracts/use-contracts';

export function ContractsScreen() {
  const { t } = useTranslation();
  const contracts = useContractsScreen();

  return (
    <Screen
      edges={['top', 'left', 'right']}
      tab="contracts"
      refreshing={contracts.refreshing}
      onRefresh={contracts.refetch}
      header={
        <View className="flex-row items-center justify-between bg-surface px-page-margin pb-gutter-lg pt-gutter-xl">
          <Text className="font-display text-headline-lg text-on-surface">
            {t('contracts.title')}
          </Text>
          <Text className="font-mono text-mono-md text-on-surface-variant">
            {t('contracts.activeCount', { count: contracts.activeCount })}
          </Text>
        </View>
      }
    >
      <View className="gap-gutter-xl px-page-margin pb-gutter-xl">
        {contracts.isError ? (
          <View className="gap-gutter-md">
            <Text className="font-body text-body-md text-on-surface-variant">
              {t('contracts.loadError')}
            </Text>
            <PrimaryButton
              label={t('contracts.retry')}
              onPress={contracts.refetch}
            />
          </View>
        ) : (
          <View className="gap-gutter-lg">
            <Tabs
              value={contracts.tab}
              onValueChange={(value) => {
                if (value === 'active' || value === 'history') {
                  contracts.setTab(value);
                }
              }}
            >
              <TabsList
                accessibilityLabel={t('contracts.filter')}
                className="h-auto w-full flex-row rounded-md border border-surface-container-high bg-surface-container p-gutter-xs"
              >
                <TabsTrigger
                  value="active"
                  className={
                    contracts.tab === 'active'
                      ? 'flex-1 bg-primary shadow-none'
                      : 'flex-1 bg-surface-container shadow-none'
                  }
                >
                  <Text
                    className={
                      contracts.tab === 'active'
                        ? 'font-headline text-label-md text-on-primary'
                        : 'font-label text-label-md text-on-surface-variant'
                    }
                  >
                    {t('contracts.active')}
                  </Text>
                </TabsTrigger>
                <TabsTrigger
                  value="history"
                  className={
                    contracts.tab === 'history'
                      ? 'flex-1 bg-primary shadow-none'
                      : 'flex-1 bg-surface-container shadow-none'
                  }
                >
                  <Text
                    className={
                      contracts.tab === 'history'
                        ? 'font-headline text-label-md text-on-primary'
                        : 'font-label text-label-md text-on-surface-variant'
                    }
                  >
                    {t('contracts.history')}
                  </Text>
                </TabsTrigger>
              </TabsList>
              <TabsContent
                value={contracts.tab}
                className="mt-gutter-lg gap-gutter-lg"
              >
                {contracts.isLoading ? (
                  <View className="gap-gutter-lg">
                    <Skeleton className="h-36 w-full rounded-md bg-surface-container-high" />
                    <Skeleton className="h-36 w-full rounded-md bg-surface-container-high" />
                  </View>
                ) : null}
                {contracts.empty ? (
                  <Text className="font-body text-body-md text-on-surface-variant">
                    {t('contracts.empty')}
                  </Text>
                ) : null}
                {contracts.rows.map((row) => (
                  <ContractCard
                    key={row.key}
                    row={row}
                    opening={
                      row.contractId !== null &&
                      contracts.openingId === row.contractId
                    }
                    onPdf={() => {
                      if (!row.contractId) return;
                      void contracts.openPdf(row.contractId);
                    }}
                    onSign={() => {
                      router.push(`/contracts/${row.reservationId}`);
                    }}
                  />
                ))}
              </TabsContent>
            </Tabs>
            {contracts.pdfError ? (
              <Text className="font-body text-body-sm text-error">
                {contracts.pdfError}
              </Text>
            ) : null}
          </View>
        )}
      </View>
    </Screen>
  );
}

function statusLabel(
  status: ReservationStatus | null,
  t: (key: string) => string,
) {
  if (status === 'ACTIVE') return t('contracts.activeBadge');
  if (status === 'APPROVED') return t('contracts.approved');
  if (status === 'COMPLETED') return t('contracts.completed');
  if (status === 'CANCELLED') return t('contracts.cancelled');
  if (status === 'PENDING') return t('contracts.pending');
  return t('contracts.signed');
}

function ContractCard({
  row,
  opening,
  onPdf,
  onSign,
}: {
  row: ContractRow;
  opening: boolean;
  onPdf: () => void;
  onSign: () => void;
}) {
  const { t } = useTranslation();
  const badgeTone = rowBadgeTone(row.action);

  return (
    <Card className="gap-gutter-md rounded-md border-surface-container-high bg-surface-container p-gutter-lg py-gutter-lg shadow-none">
      <View className="flex-row items-start justify-between gap-gutter-sm">
        <View className="gap-gutter-xs">
          <Text className="font-title text-title-md text-on-surface">
            {row.name}
          </Text>
          {row.plate ? (
            <Text className="font-mono text-mono-md text-on-surface-variant">
              {t('contracts.plate', { plate: row.plate })}
            </Text>
          ) : null}
        </View>
        <Badge className={badgeTone.badge}>
          <Text className={badgeTone.text}>{statusLabel(row.status, t)}</Text>
        </Badge>
      </View>
      {row.dates ? (
        <View className="flex-row items-center gap-gutter-sm border-t border-surface-container-high pt-gutter-md">
          <MaterialIcons name="calendar-today" size={18} color="#ADABAA" />
          <Text className="font-body text-body-md text-on-surface-variant">
            {row.dates}
          </Text>
        </View>
      ) : null}
      <ContractActions
        action={row.action}
        opening={opening}
        onPdf={onPdf}
        onSign={onSign}
      />
    </Card>
  );
}

function rowBadgeTone(action: ContractRow['action']) {
  if (action === 'sign') {
    return {
      badge: 'border-transparent bg-primary-container shadow-none',
      text: 'font-label text-label-sm uppercase text-on-primary-container',
    };
  }
  if (action === 'none') {
    return {
      badge: 'border-transparent bg-surface-container-high shadow-none',
      text: 'font-label text-label-sm uppercase text-on-surface-variant',
    };
  }
  return {
    badge: 'border-transparent bg-success-container shadow-none',
    text: 'font-label text-label-sm uppercase text-on-success-container',
  };
}

function ContractActions({
  action,
  opening,
  onPdf,
  onSign,
}: {
  action: ContractRow['action'];
  opening: boolean;
  onPdf: () => void;
  onSign: () => void;
}) {
  const { t } = useTranslation();
  if (action === 'sign') {
    return (
      <Button
        className="h-auto w-full bg-primary shadow-none"
        onPress={onSign}
      >
        <Text className="font-headline text-label-lg text-on-primary">
          {t('contracts.sign')}
        </Text>
      </Button>
    );
  }
  if (action === 'none') {
    return (
      <Text className="font-body text-body-md text-on-surface-variant">
        {t('contracts.waitingApproval')}
      </Text>
    );
  }
  return (
    <Button
      className="h-auto w-full bg-surface-container-high shadow-none"
      onPress={onPdf}
      disabled={opening}
    >
      <Text className="font-headline text-label-lg text-on-surface">
        {opening ? t('contracts.preparing') : t('contracts.viewPdf')}
      </Text>
    </Button>
  );
}
