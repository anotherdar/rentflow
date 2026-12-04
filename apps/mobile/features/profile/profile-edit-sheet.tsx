import { BottomSheetModal, BottomSheetView } from '@gorhom/bottom-sheet';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PrimaryButton } from '@/components/primary-button';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { AuthField } from '@/features/auth/auth-field';
import type { useProfileActions } from '@/features/profile/use-profile-actions';

type ProfileActions = ReturnType<typeof useProfileActions>;

export function ProfileEditSheet({ actions }: { actions: ProfileActions }) {
  const { t } = useTranslation();
  const sheetRef = useRef<BottomSheetModal>(null);
  const errors = actions.form.formState.errors;

  useEffect(() => {
    if (actions.editOpen) {
      sheetRef.current?.present();
      return;
    }
    sheetRef.current?.dismiss();
  }, [actions.editOpen]);

  return (
    <BottomSheetModal
      ref={sheetRef}
      backgroundStyle={{ backgroundColor: '#1E1E1E' }}
      handleIndicatorStyle={{ backgroundColor: '#5F5E5E' }}
      onDismiss={actions.closeEdit}
    >
      <BottomSheetView className="gap-gutter-lg px-page-margin pb-section">
        <Text className="font-headline text-headline-md text-on-surface">
          {t('profile.editTitle')}
        </Text>
        <AuthField
          control={actions.form.control}
          name="fullName"
          label={t('profile.fullName')}
          placeholder={t('profile.fullNamePlaceholder')}
          error={errors.fullName ? t('profile.nameRequired') : undefined}
        />
        {actions.formError ? (
          <Text className="font-body text-body-sm text-error">
            {actions.formError}
          </Text>
        ) : null}
        <View className="gap-gutter-sm">
          <PrimaryButton
            label={
              actions.saving ? t('profile.saving') : t('profile.save')
            }
            onPress={actions.saveEdit}
          />
          <Button
            className="h-auto w-full bg-surface-container-high shadow-none"
            onPress={actions.closeEdit}
          >
            <Text className="font-headline text-label-lg text-on-surface">
              {t('profile.cancel')}
            </Text>
          </Button>
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  );
}
