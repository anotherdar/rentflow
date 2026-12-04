import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { useContractTabs } from '@/features/contracts/use-contract-tabs';

export function ContractsScreen() {
  const { t } = useTranslation();
  const contracts = useContractTabs();

  return (
    <Screen
      edges={['top', 'left', 'right']}
      tab="contracts"
      header={
        <View className="flex-row items-center justify-between bg-surface px-page-margin pb-gutter-lg pt-gutter-xl">
          <Text className="font-display text-headline-lg text-on-surface">
            {t('contracts.title')}
          </Text>
          <Text className="font-mono text-mono-md text-on-surface-variant">
            {t('contracts.activeCount', { count: 2 })}
          </Text>
        </View>
      }
    >
      <View className="gap-gutter-xl px-page-margin pb-gutter-xl">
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
            <TabsContent value="active" className="mt-gutter-lg gap-gutter-lg">
              <ContractCard
                name="Polestar 2"
                plate="7RF-9421"
                dates="Dec 04 – Dec 07, 2026"
                badge={t('contracts.activeBadge')}
                action="pdf"
              />
              <ContractCard
                name="Rivian R1S"
                plate="8EV-3104"
                dates="Dec 12 – Dec 15, 2026"
                badge={t('contracts.approved')}
                action="sign"
              />
            </TabsContent>
            <TabsContent value="history" className="mt-gutter-lg">
              <ContractCard
                name="MINI Cooper SE"
                plate="6MC-2088"
                dates="Nov 14 – Nov 16, 2026"
                badge={t('contracts.completed')}
                action="pdf"
              />
            </TabsContent>
          </Tabs>
        </View>
      </View>
    </Screen>
  );
}

function ContractCard({
  name,
  plate,
  dates,
  badge,
  action,
}: {
  name: string;
  plate: string;
  dates: string;
  badge: string;
  action: 'pdf' | 'sign';
}) {
  const { t } = useTranslation();

  return (
    <Card className="gap-gutter-md rounded-md border-surface-container-high bg-surface-container p-gutter-lg py-gutter-lg shadow-none">
      <View className="flex-row items-start justify-between gap-gutter-sm">
        <View className="gap-gutter-xs">
          <Text className="font-title text-title-md text-on-surface">
            {name}
          </Text>
          <Text className="font-mono text-mono-md text-on-surface-variant">
            {t('contracts.plate', { plate })}
          </Text>
        </View>
        <Badge className="border-transparent bg-success-container shadow-none">
          <Text className="font-label text-label-sm uppercase text-on-success-container">
            {badge}
          </Text>
        </Badge>
      </View>
      <View className="flex-row items-center gap-gutter-sm border-t border-surface-container-high pt-gutter-md">
        <MaterialIcons name="calendar-today" size={18} color="#ADABAA" />
        <Text className="font-body text-body-md text-on-surface-variant">
          {dates}
        </Text>
      </View>
      {action === 'sign' ? (
        <View className="flex-row gap-gutter-sm">
          <Button className="h-auto flex-1 bg-surface-container-high shadow-none">
            <Text className="font-headline text-label-lg text-on-surface">
              {t('contracts.viewPdf')}
            </Text>
          </Button>
          <Button
            className="h-auto flex-1 bg-primary shadow-none"
            onPress={() => router.push('/contracts/rf-8492')}
          >
            <Text className="font-headline text-label-lg text-on-primary">
              {t('contracts.sign')}
            </Text>
          </Button>
        </View>
      ) : (
        <Button className="h-auto w-full bg-surface-container-high shadow-none">
          <Text className="font-headline text-label-lg text-on-surface">
            {t('contracts.viewPdf')}
          </Text>
        </Button>
      )}
    </Card>
  );
}
