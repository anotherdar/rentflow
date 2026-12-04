import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { AuthField } from '@/features/auth/auth-field';
import { usePasswordForm } from '@/features/profile/use-password-form';

export function PasswordScreen() {
  const { t } = useTranslation();
  const password = usePasswordForm();
  const errors = password.form.formState.errors;

  return (
    <Screen
      header={
        <View className="bg-surface px-page-margin pb-gutter-md pt-gutter-xl">
          <View className="flex-row items-center gap-gutter-md">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('password.back')}
              onPress={() => router.back()}
              className="h-10 w-10 items-center justify-center rounded border border-surface-container-high bg-surface-container"
            >
              <MaterialIcons name="arrow-back" size={22} color="#FFFFFF" />
            </Pressable>
            <Text className="font-display text-headline-md text-on-surface">
              {t('password.title')}
            </Text>
          </View>
        </View>
      }
    >
      <View className="flex-1 justify-between gap-gutter-xl px-page-margin py-gutter-xl">
        <View className="gap-gutter-xl">
          <View className="gap-gutter-lg">
            <AuthField
              control={password.form.control}
              name="currentPassword"
              label={t('password.current')}
              placeholder={t('password.currentPlaceholder')}
              secure
              visible={password.visible.current}
              onToggle={() => password.toggle('current')}
              toggleLabel={t('auth.showPassword')}
              error={
                errors.currentPassword ? t('auth.passwordShort') : undefined
              }
            />
            <View className="gap-gutter-xs">
              <AuthField
                control={password.form.control}
                name="newPassword"
                label={t('password.next')}
                placeholder={t('password.nextPlaceholder')}
                secure
                visible={password.visible.next}
                onToggle={() => password.toggle('next')}
                toggleLabel={t('auth.showPassword')}
                error={errors.newPassword ? t('auth.passwordShort') : undefined}
              />
              <Text className="font-body text-body-sm text-on-surface-variant">
                {t('password.hint')}
              </Text>
            </View>
            <AuthField
              control={password.form.control}
              name="confirmPassword"
              label={t('password.confirm')}
              placeholder={t('password.confirmPlaceholder')}
              secure
              visible={password.visible.confirm}
              onToggle={() => password.toggle('confirm')}
              toggleLabel={t('auth.showPassword')}
              error={
                errors.confirmPassword ? t('password.mismatch') : undefined
              }
            />
          </View>
          {password.formError ? (
            <Text className="font-body text-body-sm text-error">
              {password.formError}
            </Text>
          ) : null}
          {password.succeeded ? (
            <Text className="font-body text-body-sm text-on-success-container">
              {t('password.updated')}
            </Text>
          ) : null}
        </View>
        <View className="pb-gutter-md">
          <PrimaryButton
            label={t('password.update')}
            onPress={password.submit}
          />
        </View>
      </View>
    </Screen>
  );
}
