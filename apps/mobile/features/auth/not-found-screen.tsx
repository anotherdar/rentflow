import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '@/components/brand-mark';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Text } from '@/components/ui/text';

export function NotFoundScreen() {
  const { t } = useTranslation();

  return (
    <Screen>
      <View className="flex-1 justify-between gap-gutter-xl px-page-margin py-section">
        <View className="flex-row items-center gap-gutter-sm">
          <BrandMark size="sm" />
          <Text className="font-display text-headline-md text-on-surface">
            RentFlow
          </Text>
        </View>
        <View className="items-center gap-gutter-lg">
          <View className="h-16 w-16 items-center justify-center rounded-md border border-surface-container-high bg-surface-container">
            <MaterialIcons name="wrong-location" size={32} color="#FFAA00" />
          </View>
          <View className="items-center gap-gutter-sm">
            <Text className="font-mono text-mono-md text-primary">
              {t('notFound.code')}
            </Text>
            <Text className="text-center font-display text-display-lg-mobile text-on-surface">
              {t('notFound.title')}
            </Text>
            <Text className="max-w-xs text-center font-body text-body-md text-on-surface-variant">
              {t('notFound.body')}
            </Text>
          </View>
        </View>
        <PrimaryButton
          icon="directions-car"
          label={t('notFound.back')}
          onPress={() => router.replace('/explore')}
        />
      </View>
    </Screen>
  );
}
