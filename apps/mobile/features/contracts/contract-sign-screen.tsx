import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';

export function ContractSignScreen() {
  const { t } = useTranslation();

  return (
    <Screen
      header={
        <View className="bg-surface px-page-margin pb-gutter-md pt-gutter-xl">
          <View className="flex-row items-center justify-between gap-gutter-md">
            <View className="flex-row items-center gap-gutter-md">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('contract.back')}
                onPress={() => router.back()}
                className="h-10 w-10 items-center justify-center rounded border border-outline-variant bg-surface-container"
              >
                <MaterialIcons name="arrow-back" size={22} color="#FFFFFF" />
              </Pressable>
              <View>
                <Text className="font-display text-headline-md text-on-surface">
                  {t('contract.title')}
                </Text>
                <Text className="font-mono text-mono-md text-on-surface-variant">
                  #RF-8492 · Polestar 2
                </Text>
              </View>
            </View>
            <Badge className="border-transparent bg-success-container">
              <Text className="font-label text-label-sm uppercase text-on-success-container">
                {t('contract.approved')}
              </Text>
            </Badge>
          </View>
        </View>
      }
    >
      <View className="flex-1 justify-between gap-gutter-xl px-page-margin py-gutter-xl">
        <View className="gap-gutter-lg">
          <View className="gap-gutter-sm">
            <Text className="font-title text-title-md text-on-surface">
              {t('contract.terms')}
            </Text>
            <Card className="gap-gutter-sm rounded-md border-outline-variant bg-surface-container p-gutter-lg py-gutter-lg shadow-none">
              <Text className="font-body text-body-md text-on-surface-variant">
                {t('contract.termsBody')}
              </Text>
              <Text className="font-body text-body-sm text-on-surface-variant">
                {t('contract.termsNote')}
              </Text>
            </Card>
          </View>
          <View className="gap-gutter-sm">
            <Text className="font-title text-title-md text-on-surface">
              {t('contract.verify')}
            </Text>
            <Button className="h-auto w-full border border-outline-variant bg-surface-container shadow-none">
              <MaterialIcons name="photo-camera" size={18} color="#FFAA00" />
              <Text className="font-headline text-label-lg text-on-surface">
                {t('contract.upload')}
              </Text>
            </Button>
          </View>
          <View className="gap-gutter-sm">
            <View className="flex-row items-center justify-between">
              <Text className="font-title text-title-md text-on-surface">
                {t('contract.signature')}
              </Text>
              <Button className="h-auto bg-surface-container-high px-gutter-md py-gutter-xs shadow-none">
                <Text className="font-headline text-label-md text-on-surface">
                  {t('contract.clear')}
                </Text>
              </Button>
            </View>
            <View className="h-40 items-center justify-center rounded-md border border-outline-variant bg-signature-canvas">
              <Text className="font-body text-body-md text-outline">
                {t('contract.signHere')}
              </Text>
            </View>
          </View>
        </View>
        <View className="pb-gutter-md">
          <PrimaryButton label={t('contract.accept')} />
        </View>
      </View>
    </Screen>
  );
}
