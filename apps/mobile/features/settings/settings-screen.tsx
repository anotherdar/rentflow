import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { LanguageSheet } from '@/components/language-sheet';
import { Screen } from '@/components/screen';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Switch } from '@/components/ui/switch';
import { clearToken } from '@/lib/storage/token';
import {
  useLocale,
  useNotificationsEnabled,
  useSessionStore,
} from '@/lib/store/session';

export function SettingsScreen() {
  const { t } = useTranslation();
  const locale = useLocale();
  const notifications = useNotificationsEnabled();
  const setNotifications = useSessionStore(
    (state) => state.setNotificationsEnabled,
  );
  const clearSession = useSessionStore((state) => state.clearSession);
  const sheetRef = useRef<BottomSheetModal>(null);
  const language =
    locale === 'en' ? t('settings.english') : t('settings.spanish');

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
            <View className="flex-row items-center justify-between px-gutter-lg py-gutter-lg">
              <View className="flex-row items-center gap-gutter-md">
                <MaterialIcons name="notifications" size={22} color="#ADABAA" />
                <Text className="font-body text-body-lg text-on-surface">
                  {t('settings.notifications')}
                </Text>
              </View>
              <Switch
                checked={notifications}
                onCheckedChange={setNotifications}
                accessibilityLabel={t('settings.notificationsLabel')}
                className="shadow-none"
              />
            </View>
            <View className="h-px bg-surface-container-high" />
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
            <LegalRow label={t('settings.terms')} icon="gavel" />
            <View className="h-px bg-surface-container-high" />
            <LegalRow label={t('settings.privacy')} icon="shield" />
          </Section>
        </View>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button className="mt-gutter-md h-auto w-full border border-surface-container-high bg-surface-container shadow-none">
              <MaterialIcons name="logout" size={18} color="#FF5451" />
              <Text className="font-headline text-label-lg text-error">
                {t('settings.logout')}
              </Text>
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="border-outline-variant bg-surface-container">
            <AlertDialogHeader>
              <AlertDialogTitle className="font-headline text-on-surface">
                {t('settings.logoutTitle')}
              </AlertDialogTitle>
              <AlertDialogDescription className="font-body text-on-surface-variant">
                {t('settings.logoutBody')}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="shadow-none">
                <Text className="text-on-surface">{t('settings.cancel')}</Text>
              </AlertDialogCancel>
              <AlertDialogAction
                className="bg-primary shadow-none"
                onPress={() => {
                  void clearToken().then(() => {
                    clearSession();
                  });
                }}
              >
                <Text className="text-on-primary">{t('settings.logout')}</Text>
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </View>
      <LanguageSheet ref={sheetRef} />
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
}: {
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
}) {
  return (
    <Pressable className="flex-row items-center justify-between px-gutter-lg py-gutter-lg">
      <View className="flex-row items-center gap-gutter-md">
        <MaterialIcons name={icon} size={22} color="#ADABAA" />
        <Text className="font-body text-body-lg text-on-surface">{label}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={22} color="#ADABAA" />
    </Pressable>
  );
}
