import { MaterialIcons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useRef, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { ConfirmSheet } from '@/components/confirm-sheet';
import { LanguageSheet } from '@/components/language-sheet';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ApiError, useCloseAccount } from '@rentflow/client';
import { notify } from '@/components/toaster';
import { clearToken } from '@/lib/storage/token';
import { useLocale, useSessionStore } from '@/lib/store/session';

export function SettingsScreen() {
  const { t } = useTranslation();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const clearSession = useSessionStore((state) => state.clearSession);
  const sheetRef = useRef<BottomSheetModal>(null);
  const closeSheetRef = useRef<BottomSheetModal>(null);
  const logoutSheetRef = useRef<BottomSheetModal>(null);
  const language =
    locale === 'en' ? t('settings.english') : t('settings.spanish');
  const closeAccount = useCloseAccount({
    onSuccess: async () => {
      await clearToken();
      queryClient.clear();
      clearSession();
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'ACCOUNT_IN_USE') {
        notify.error(t('settings.closeBlocked'));
        return;
      }
      notify.error(t('settings.closeFailed'));
    },
  });

  return (
    <Screen
      edges={['top', 'left', 'right']}
      tab="settings"
      header={
        <View className="bg-surface px-page-margin pb-gutter-lg pt-gutter-xl">
          <Text className="font-display text-headline-lg text-on-surface">
            {t('settings.title')}
          </Text>
        </View>
      }
    >
      <View className="flex-1 justify-between px-page-margin pb-gutter-xl">
        <View className="gap-gutter-xl">
          <Section title={t('settings.security')}>
            <Pressable
              onPress={() => router.push('/profile/password')}
              className="flex-row items-center justify-between px-gutter-lg py-gutter-lg"
            >
              <View className="flex-row items-center gap-gutter-md">
                <MaterialIcons name="lock" size={22} color="#ADABAA" />
                <Text className="font-body text-body-lg text-on-surface">
                  {t('settings.changePassword')}
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={22} color="#ADABAA" />
            </Pressable>
          </Section>
          <Section title={t('settings.preferences')}>
            <Pressable
              onPress={() => sheetRef.current?.present()}
              className="flex-row items-center justify-between px-gutter-lg py-gutter-lg"
            >
              <View className="flex-row items-center gap-gutter-md">
                <MaterialIcons name="language" size={22} color="#ADABAA" />
                <Text className="font-body text-body-lg text-on-surface">
                  {t('settings.language', { language })}
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={22} color="#ADABAA" />
            </Pressable>
          </Section>
          <Section title={t('settings.legal')}>
            <LegalRow
              label={t('settings.terms')}
              icon="gavel"
              onPress={() => router.push('/terms')}
            />
            <View className="h-px bg-surface-container-high" />
            <LegalRow
              label={t('settings.privacy')}
              icon="shield"
              onPress={() => router.push('/privacy')}
            />
          </Section>
          <Section title={t('settings.account')}>
            <Pressable
              onPress={() => closeSheetRef.current?.present()}
              className="flex-row items-center justify-between px-gutter-lg py-gutter-lg"
            >
              <View className="flex-row items-center gap-gutter-md">
                <MaterialIcons name="person-off" size={22} color="#ADABAA" />
                <Text className="font-body text-body-lg text-on-surface">
                  {t('settings.closeAccount')}
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={22} color="#ADABAA" />
            </Pressable>
          </Section>
        </View>
        <Button
          className="mt-gutter-md h-auto w-full border border-surface-container-high bg-surface-container shadow-none"
          onPress={() => logoutSheetRef.current?.present()}
        >
          <MaterialIcons name="logout" size={18} color="#FF5451" />
          <Text className="font-headline text-label-lg text-error">
            {t('settings.logout')}
          </Text>
        </Button>
      </View>
      <LanguageSheet ref={sheetRef} />
      <ConfirmSheet
        ref={closeSheetRef}
        title={t('settings.closeTitle')}
        body={t('settings.closeBody')}
        confirmLabel={t('settings.closeAccount')}
        cancelLabel={t('settings.cancel')}
        onConfirm={() => {
          if (closeAccount.isPending) return;
          closeAccount.mutate();
        }}
      />
      <ConfirmSheet
        ref={logoutSheetRef}
        title={t('settings.logoutTitle')}
        body={t('settings.logoutBody')}
        confirmLabel={t('settings.logout')}
        cancelLabel={t('settings.cancel')}
        onConfirm={() => {
          void clearToken().then(() => {
            queryClient.clear();
            clearSession();
          });
        }}
      />
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-gutter-sm">
      <Text className="px-gutter-xs font-label text-label-md text-on-surface-variant">
        {title}
      </Text>
      <View className="overflow-hidden rounded-md border border-surface-container-high bg-surface-container">
        {children}
      </View>
    </View>
  );
}

function LegalRow({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center justify-between px-gutter-lg py-gutter-lg"
    >
      <View className="flex-row items-center gap-gutter-md">
        <MaterialIcons name={icon} size={22} color="#ADABAA" />
        <Text className="font-body text-body-lg text-on-surface">{label}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={22} color="#ADABAA" />
    </Pressable>
  );
}
