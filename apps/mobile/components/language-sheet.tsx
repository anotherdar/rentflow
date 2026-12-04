import { BottomSheetModal, BottomSheetView } from '@gorhom/bottom-sheet';
import { forwardRef } from 'react';
import { Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/ui/text';
import { useLocale, useSessionStore } from '@/lib/store/session';

export const LanguageSheet = forwardRef<BottomSheetModal>(
  function LanguageSheet(_props, ref) {
    const { t } = useTranslation();
    const locale = useLocale();
    const setLocale = useSessionStore((state) => state.setLocale);

    return (
      <BottomSheetModal
        ref={ref}
        backgroundStyle={{ backgroundColor: '#1E1E1E' }}
        handleIndicatorStyle={{ backgroundColor: '#5F5E5E' }}
      >
        <BottomSheetView className="gap-gutter-sm px-page-margin pb-section">
          <Text className="font-headline text-headline-md text-on-surface">
            {t('settings.languageTitle')}
          </Text>
          <LanguageOption
            label={t('settings.spanish')}
            selected={locale === 'es'}
            onPress={() => setLocale('es')}
          />
          <LanguageOption
            label={t('settings.english')}
            selected={locale === 'en'}
            onPress={() => setLocale('en')}
          />
        </BottomSheetView>
      </BottomSheetModal>
    );
  },
);

function LanguageOption({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={
        selected
          ? 'rounded-md bg-primary px-gutter-lg py-gutter-lg'
          : 'rounded-md bg-surface-container-high px-gutter-lg py-gutter-lg'
      }
    >
      <Text
        className={
          selected
            ? 'font-headline text-label-lg text-on-primary'
            : 'font-body text-body-lg text-on-surface'
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}
