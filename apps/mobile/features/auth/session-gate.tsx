import { useMe } from '@rentflow/client';
import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { AdminBlockedScreen } from '@/features/auth/admin-blocked-screen';
import { sessionGate } from '@/lib/route-access';
import { clearToken } from '@/lib/storage/token';
import { useHasToken, useSessionStore } from '@/lib/store/session';

export function SessionGate({
  boot,
  children,
}: {
  boot: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const hasToken = useHasToken();
  const me = useMe({ enabled: hasToken, retry: false });
  const gate = sessionGate(hasToken, me.data?.role, me.isPending);

  useEffect(() => {
    if (!me.data?.role || me.data.role === 'CLIENT') return;
    void clearToken().then(() => {
      useSessionStore.getState().clearSession();
    });
  }, [me.data?.role]);

  if (hasToken && me.isError) {
    return (
      <Screen>
        <View className="flex-1 justify-center gap-gutter-md px-page-margin">
          <Text className="font-body text-body-md text-on-surface-variant">
            {t('auth.sessionError')}
          </Text>
          <PrimaryButton
            icon="refresh"
            label={t('catalog.retry')}
            onPress={() => {
              void me.refetch();
            }}
          />
        </View>
      </Screen>
    );
  }
  if (gate === 'loading') return boot;
  if (gate === 'blocked') return <AdminBlockedScreen />;
  return children;
}
