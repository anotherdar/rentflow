import { MaterialIcons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import { Controller } from 'react-hook-form';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '@/components/brand-mark';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { AuthField } from '@/features/auth/auth-field';
import { useRegisterForm } from '@/features/auth/use-register-form';

export function RegisterScreen() {
  const { t } = useTranslation();
  const register = useRegisterForm();
  const errors = register.form.formState.errors;

  return (
    <Screen>
      <View className="flex-1 justify-between gap-gutter-lg px-page-margin py-gutter-xl">
        <View className="gap-gutter-xs pt-gutter-sm">
          <View className="mb-gutter-sm flex-row items-center gap-gutter-sm">
            <BrandMark size="sm" />
            <Text className="font-display text-headline-md text-on-surface">
              RentFlow
            </Text>
          </View>
          <Text className="font-display text-display-lg-mobile text-on-surface">
            {t('auth.registerTitle')}
          </Text>
          <Text className="font-body text-body-md text-on-surface-variant">
            {t('auth.registerBody')}
          </Text>
        </View>
        <View className="flex-1 justify-center gap-gutter-md">
          <AuthField
            control={register.form.control}
            name="fullName"
            label={t('auth.fullName')}
            placeholder={t('auth.namePlaceholder')}
            error={errors.fullName ? t('auth.nameRequired') : undefined}
          />
          <AuthField
            control={register.form.control}
            name="email"
            label={t('auth.email')}
            placeholder="alex.mercer@rentflow.io"
            keyboard="email-address"
            error={errors.email ? t('auth.emailInvalid') : undefined}
          />
          <AuthField
            control={register.form.control}
            name="phone"
            label={t('auth.phone')}
            placeholder={t('auth.phonePlaceholder')}
            keyboard="phone-pad"
            error={errors.phone ? t('auth.phoneRequired') : undefined}
          />
          <AuthField
            control={register.form.control}
            name="password"
            label={t('auth.password')}
            placeholder={t('auth.newPasswordPlaceholder')}
            secure
            visible={register.passwordVisible}
            onToggle={register.togglePassword}
            toggleLabel={
              register.passwordVisible
                ? t('auth.hidePassword')
                : t('auth.showPassword')
            }
            error={errors.password ? t('auth.passwordShort') : undefined}
          />
          <Pressable className="mt-gutter-xs items-center gap-gutter-xs rounded-md border-2 border-dashed border-surface-container-high bg-surface-container px-gutter-lg py-gutter-lg">
            <MaterialIcons name="photo-camera" size={24} color="#FFAA00" />
            <Text className="text-center font-label text-label-md text-on-surface">
              {t('auth.licenseOptional')}
            </Text>
          </Pressable>
          <Controller
            control={register.form.control}
            name="privacyAccepted"
            render={({ field }) => (
              <View className="gap-gutter-xs">
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: field.value === true }}
                  onPress={() => field.onChange(field.value !== true)}
                  className="flex-row items-start gap-gutter-md"
                >
                  <MaterialIcons
                    name={
                      field.value === true
                        ? 'check-box'
                        : 'check-box-outline-blank'
                    }
                    size={22}
                    color="#FFAA00"
                  />
                  <Text className="flex-1 font-body text-body-md text-on-surface">
                    {t('auth.privacyAccept')}
                  </Text>
                </Pressable>
                <Pressable onPress={() => router.push('/privacy')}>
                  <Text className="font-headline text-label-lg text-primary">
                    {t('auth.privacyLink')}
                  </Text>
                </Pressable>
                {errors.privacyAccepted ? (
                  <Text className="font-body text-body-sm text-error">
                    {t('auth.privacyRequired')}
                  </Text>
                ) : null}
              </View>
            )}
          />
          <PrimaryButton
            icon="person-add"
            label={t('auth.createAccount')}
            onPress={register.submit}
          />
        </View>
        <View className="items-center border-t border-surface-container-high pb-gutter-md pt-gutter-md">
          <Link href="/login">
            <Text className="font-body text-body-md text-on-surface-variant">
              {t('auth.hasAccount')}{' '}
              <Text className="font-headline text-label-lg text-primary">
                {t('auth.signIn')}
              </Text>
            </Text>
          </Link>
        </View>
      </View>
    </Screen>
  );
}
