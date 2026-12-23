import { MaterialIcons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '@/components/brand-mark';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { clearToken } from '@/lib/storage/token';
import { useSessionStore } from '@/lib/store/session';

export function AdminBlockedScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const clearSession = useSessionStore((state) => state.clearSession);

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
            <MaterialIcons
              name="admin-panel-settings"
              size={32}
              color="#FFAA00"
            />
          </View>
          <View className="items-center gap-gutter-sm">
            <Text className="text-center font-display text-display-lg-mobile text-on-surface">
              {t('auth.adminTitle')}
            </Text>
            <Text className="max-w-xs text-center font-body text-body-md text-on-surface-variant">
              {t('auth.adminBody')}
            </Text>
          </View>
        </View>
        <PrimaryButton
          icon="logout"
          label={t('settings.logout')}
          onPress={() => {
            void clearToken().then(() => {
              queryClient.clear();
              clearSession();
            });
          }}
        />
      </View>
    </Screen>
  );
}
