import { Link } from 'expo-router';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '@/components/brand-mark';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { AuthField } from '@/features/auth/auth-field';
import { useLoginForm } from '@/features/auth/use-login-form';

export function LoginScreen() {
  const { t } = useTranslation();
  const login = useLoginForm();
  const errors = login.form.formState.errors;

  return (
    <Screen>
      <View className="flex-1 justify-between px-page-margin py-section">
        <View className="gap-gutter-xl pt-gutter-xl">
          <View className="flex-row items-center gap-gutter-md">
            <BrandMark />
            <Text className="font-display text-headline-lg text-on-surface">
              RentFlow
            </Text>
          </View>
          <View className="gap-gutter-xs">
            <Text className="font-display text-display-lg-mobile text-on-surface">
              {t('auth.welcomeTitle')}
            </Text>
            <Text className="font-body text-body-md text-on-surface-variant">
              {t('auth.welcomeBody')}
            </Text>
          </View>
        </View>
        <View className="gap-gutter-lg py-gutter-xl">
          <AuthField
            control={login.form.control}
            name="email"
            label={t('auth.email')}
            placeholder={t('auth.emailPlaceholder')}
            keyboard="email-address"
            error={errors.email ? t('auth.emailInvalid') : undefined}
          />
          <AuthField
            control={login.form.control}
            name="password"
            label={t('auth.password')}
            placeholder={t('auth.passwordPlaceholder')}
            secure
            visible={login.passwordVisible}
            onToggle={login.togglePassword}
            toggleLabel={
              login.passwordVisible
                ? t('auth.hidePassword')
                : t('auth.showPassword')
            }
            error={errors.password ? t('auth.passwordShort') : undefined}
          />
          <PrimaryButton
            icon="login"
            label={t('auth.signIn')}
            onPress={login.submit}
          />
        </View>
        <View className="items-center gap-gutter-md border-t border-surface-container-high pb-gutter-md pt-gutter-lg">
          <View className="flex-row items-center gap-gutter-lg">
            <Link href="/terms">
              <Text className="font-headline text-label-lg text-primary">
                {t('auth.terms')}
              </Text>
            </Link>
            <Link href="/privacy">
              <Text className="font-headline text-label-lg text-primary">
                {t('auth.privacy')}
              </Text>
            </Link>
          </View>
          <Link href="/register">
            <Text className="font-body text-body-md text-on-surface-variant">
              {t('auth.noAccount')}{' '}
              <Text className="font-headline text-label-lg text-primary">
                {t('auth.signUp')}
              </Text>
            </Text>
          </Link>
        </View>
      </View>
    </Screen>
  );
}
