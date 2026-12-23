import { MaterialIcons } from '@expo/vector-icons';
import { Controller } from 'react-hook-form';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '@/components/brand-mark';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { AuthField } from '@/features/auth/auth-field';
import { useAuthMode } from '@/features/auth/use-auth-mode';
import { useLoginForm } from '@/features/auth/use-login-form';
import { useRegisterForm } from '@/features/auth/use-register-form';

export function AuthGateScreen() {
  const { t } = useTranslation();
  const mode = useAuthMode();
  const login = useLoginForm();
  const register = useRegisterForm();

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
              {mode.registering ? t('auth.createTitle') : t('auth.driveTitle')}
            </Text>
            <Text className="font-body text-body-md text-on-surface-variant">
              {mode.registering ? t('auth.createBody') : t('auth.driveBody')}
            </Text>
          </View>
        </View>
        <View className="gap-gutter-lg py-gutter-xl">
          {mode.registering ? (
            <AuthField
              control={register.form.control}
              name="email"
              label={t('auth.email')}
              placeholder={t('auth.emailPlaceholder')}
              keyboard="email-address"
            />
          ) : (
            <AuthField
              control={login.form.control}
              name="email"
              label={t('auth.email')}
              placeholder={t('auth.emailPlaceholder')}
              keyboard="email-address"
            />
          )}
          {mode.registering ? (
            <AuthField
              control={register.form.control}
              name="password"
              label={t('auth.password')}
              placeholder={t('auth.passwordPlaceholder')}
              secure
              visible={register.passwordVisible}
              onToggle={register.togglePassword}
              toggleLabel={t('auth.showPassword')}
            />
          ) : (
            <AuthField
              control={login.form.control}
              name="password"
              label={t('auth.password')}
              placeholder={t('auth.passwordPlaceholder')}
              secure
              visible={login.passwordVisible}
              onToggle={login.togglePassword}
              toggleLabel={t('auth.showPassword')}
            />
          )}
          {mode.registering ? (
            <Pressable className="flex-row items-center justify-between rounded-md border border-outline-variant bg-surface-container px-gutter-lg py-gutter-lg">
              <View className="flex-row items-center gap-gutter-md">
                <MaterialIcons name="badge" size={22} color="#FFAA00" />
                <Text className="font-body text-body-md text-on-surface-variant">
                  {t('auth.licenseUpload')}
                </Text>
              </View>
              <MaterialIcons name="file-upload" size={22} color="#ADABAA" />
            </Pressable>
          ) : null}
          {mode.registering ? (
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
                </View>
              )}
            />
          ) : null}
          <PrimaryButton
            icon={mode.registering ? 'person-add' : 'login'}
            label={
              mode.registering ? t('auth.createAccount') : t('auth.signIn')
            }
            onPress={mode.registering ? register.submit : login.submit}
          />
        </View>
        <View className="items-center gap-gutter-sm border-t border-outline-variant pb-gutter-md pt-gutter-lg">
          <View className="flex-row items-center gap-gutter-lg">
            <Pressable onPress={() => router.push('/terms')}>
              <Text className="font-headline text-label-lg text-primary">
                {t('auth.terms')}
              </Text>
            </Pressable>
            <Pressable onPress={() => router.push('/privacy')}>
              <Text className="font-headline text-label-lg text-primary">
                {t('auth.privacy')}
              </Text>
            </Pressable>
          </View>
          <Text className="font-body text-body-md text-on-surface-variant">
            {mode.registering ? t('auth.hasAccount') : t('auth.newHere')}
          </Text>
          <Pressable
            onPress={mode.toggle}
            className="flex-row items-center gap-gutter-xs"
          >
            <Text className="font-headline text-label-lg text-primary">
              {mode.registering
                ? t('auth.signInInstead')
                : t('auth.registerLicense')}
            </Text>
            <MaterialIcons name="arrow-forward" size={18} color="#FFAA00" />
          </Pressable>
        </View>
      </View>
    </Screen>
  );
}
