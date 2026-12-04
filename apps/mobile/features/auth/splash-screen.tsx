import { router } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '@/components/brand-mark';
import { FadeSurface } from '@/components/motion/fade-surface';
import { Text } from '@/components/ui/text';
import { motionDuration, surfaceEnter } from '@/lib/motion';
import { useHasToken } from '@/lib/store/session';

export function SplashScreen() {
  const { t } = useTranslation();
  const hasToken = useHasToken();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const duration = motionDuration(reduceMotion, surfaceEnter.duration);
    const timer = setTimeout(() => {
      router.replace(hasToken ? '/explore' : '/onboarding');
    }, duration);
    return () => clearTimeout(timer);
  }, [hasToken, reduceMotion]);

  return (
    <FadeSurface>
      <View className="flex-1 items-center justify-between bg-surface px-page-margin py-section">
        <View className="h-6" />
        <View className="items-center gap-gutter-lg">
          <BrandMark size="lg" />
          <View className="items-center gap-gutter-xs">
            <Text className="font-display text-display-lg text-on-surface">
              RentFlow
            </Text>
            <Text className="font-body text-body-md text-on-surface-variant">
              {t('splash.tagline')}
            </Text>
          </View>
        </View>
        <View className="w-full max-w-xs pb-gutter-md">
          <View
            accessibilityRole="progressbar"
            className="h-1 overflow-hidden rounded-full bg-surface-container-high"
          >
            <View className="h-full w-2/3 rounded-full bg-primary" />
          </View>
        </View>
      </View>
    </FadeSurface>
  );
}
