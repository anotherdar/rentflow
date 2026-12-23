import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { WebView } from 'react-native-webview';
import { Screen } from '@/components/screen';
import { PrimaryButton } from '@/components/primary-button';
import { Text } from '@/components/ui/text';
import { useLocale } from '@/lib/store/session';
import { legalWebUrl, webBaseUrl } from '@/lib/web-url';

export function LegalScreen({ page }: { page: 'terms' | 'privacy' }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const origin = webBaseUrl();
  const uri = legalWebUrl(page, locale);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  return (
    <Screen
      scroll={false}
      header={
        <View className="bg-surface px-page-margin pb-gutter-md pt-gutter-xl">
          <View className="flex-row items-center gap-gutter-md">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('legal.back')}
              onPress={() => router.back()}
              className="h-10 w-10 items-center justify-center rounded border border-surface-container-high bg-surface-container"
            >
              <MaterialIcons name="arrow-back" size={22} color="#FFFFFF" />
            </Pressable>
            <Text className="font-display text-headline-md text-on-surface">
              {t(`settings.${page}`)}
            </Text>
          </View>
        </View>
      }
    >
      {failed ? (
        <View className="flex-1 justify-center gap-gutter-md px-page-margin">
          <Text className="font-body text-body-md text-on-surface-variant">
            {t('legal.loadFailed')}
          </Text>
          <PrimaryButton
            icon="refresh"
            label={t('legal.retry')}
            onPress={() => {
              setFailed(false);
              setAttempt((value) => value + 1);
            }}
          />
        </View>
      ) : (
        <WebView
          key={attempt}
          source={{ uri }}
          style={{ flex: 1, backgroundColor: '#121212' }}
          onError={() => setFailed(true)}
          onHttpError={() => setFailed(true)}
          onShouldStartLoadWithRequest={(request) => {
            if (request.url === 'about:blank') return true;
            try {
              return new URL(request.url).origin === new URL(origin).origin;
            } catch {
              return false;
            }
          }}
        />
      )}
    </Screen>
  );
}
