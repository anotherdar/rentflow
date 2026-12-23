import { router } from 'expo-router';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PrimaryButton } from '@/components/primary-button';
import { FadeSurface } from '@/components/motion/fade-surface';
import { Screen } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { StatePressable } from '@/components/motion/state-pressable';
import { OnboardingArt } from '@/features/auth/onboarding-art';
import { useOnboarding } from '@/features/auth/use-onboarding';

export function OnboardingScreen() {
  const { t } = useTranslation();
  const onboarding = useOnboarding();
  const slide = onboarding.slide;

  return (
    <Screen>
      <View className="flex-1 justify-between px-page-margin py-gutter-xl">
        <View className="items-end">
          {onboarding.last ? (
            <View className="h-8" />
          ) : (
            <StatePressable
              idleColor="#121212"
              activeColor="#1E1E1E"
              onPress={() => router.replace('/login')}
              className="rounded px-gutter-sm py-gutter-xs"
            >
              <Text className="font-label text-label-md text-on-surface-variant">
                {t('onboarding.skip')}
              </Text>
            </StatePressable>
          )}
        </View>
        <FadeSurface
          key={slide}
          fill={false}
          shift={24}
          className="my-auto gap-gutter-xl py-gutter-xl"
        >
          <View className="aspect-square w-full max-w-72 self-center items-center justify-center rounded-md border border-surface-container-high bg-surface-container p-gutter-xl">
            <OnboardingArt
              slide={slide}
              accessibilityLabel={t(`onboarding.slides.${slide}.title`)}
            />
          </View>
          <View className="gap-gutter-md">
            <Text className="font-display text-display-lg-mobile text-on-surface">
              {t(`onboarding.slides.${slide}.title`)}
            </Text>
            <Text className="font-body text-body-lg text-on-surface-variant">
              {t(`onboarding.slides.${slide}.body`)}
            </Text>
          </View>
        </FadeSurface>
        <View className="gap-gutter-xl pb-gutter-md">
          <View
            accessibilityLabel={t('onboarding.progress')}
            className="flex-row items-center justify-center gap-gutter-sm"
          >
            {[0, 1, 2].map((dot) => (
              <View
                key={dot}
                className={
                  dot === onboarding.index
                    ? 'h-2 w-6 rounded-full bg-primary'
                    : 'h-2 w-2 rounded-full bg-surface-container-high'
                }
              />
            ))}
          </View>
          <PrimaryButton
            icon={onboarding.last ? 'login' : 'arrow-forward'}
            label={
              onboarding.last ? t('onboarding.start') : t('onboarding.next')
            }
            onPress={() => {
              if (onboarding.last) {
                router.replace('/login');
                return;
              }
              onboarding.next();
            }}
          />
        </View>
      </View>
    </Screen>
  );
}
