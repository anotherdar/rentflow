import type { PublicUser } from '@rentflow/shared';
import { useMe } from '@rentflow/client';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useRef } from 'react';
import { View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { LicenseSourceSheet } from '@/components/license-source-sheet';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { ProfileEditSheet } from '@/features/profile/profile-edit-sheet';
import { useProfileActions } from '@/features/profile/use-profile-actions';

export function ProfileScreen() {
  const { t } = useTranslation();
  const me = useMe();

  const refresh = () => {
    void me.refetch();
  };
  const refreshing = me.isRefetching && !me.isLoading;

  if (me.isError) {
    return (
      <Screen
        edges={['top', 'left', 'right']}
        tab="profile"
        refreshing={refreshing}
        onRefresh={refresh}
        header={<ProfileTitle />}
      >
        <View className="gap-gutter-md px-page-margin py-gutter-xl">
          <Text className="font-body text-body-md text-on-surface-variant">
            {t('profile.loadError')}
          </Text>
          <PrimaryButton
            label={t('profile.retry')}
            onPress={refresh}
          />
        </View>
      </Screen>
    );
  }

  if (!me.data) {
    return (
      <Screen
        edges={['top', 'left', 'right']}
        tab="profile"
        header={<ProfileTitle />}
      >
        <View className="gap-gutter-md px-page-margin py-gutter-xl">
          <Skeleton className="h-20 w-20 self-center rounded-full bg-surface-container-high" />
          <Skeleton className="h-6 w-40 self-center rounded bg-surface-container-high" />
          <Skeleton className="h-28 w-full rounded-md bg-surface-container-high" />
        </View>
      </Screen>
    );
  }

  return (
    <ProfileBody
      user={me.data}
      refreshing={refreshing}
      onRefresh={refresh}
    />
  );
}

function ProfileTitle() {
  const { t } = useTranslation();
  return (
    <View className="bg-surface px-page-margin pb-gutter-lg pt-gutter-xl">
      <Text className="font-display text-headline-lg text-on-surface">
        {t('tabs.profile')}
      </Text>
    </View>
  );
}

function ProfileBody({
  user,
  refreshing,
  onRefresh,
}: {
  user: PublicUser;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const { t } = useTranslation();
  const actions = useProfileActions(user.fullName);
  const licenseSheetRef = useRef<BottomSheetModal>(null);
  const hasDocument = Boolean(user.documentUrl);
  const phone = user.phone?.trim() ? user.phone : t('profile.phoneEmpty');

  return (
    <>
      <Screen
        edges={['top', 'left', 'right']}
        tab="profile"
        refreshing={refreshing}
        onRefresh={onRefresh}
        header={
          <View className="items-center gap-gutter-md bg-surface px-page-margin pb-gutter-lg pt-gutter-xl">
            <Avatar
              className="h-20 w-20 border border-surface-container-high bg-surface-container"
              alt={user.fullName}
            >
              <AvatarFallback className="bg-surface-container">
                <MaterialIcons name="person" size={36} color="#FFAA00" />
              </AvatarFallback>
            </Avatar>
            <View className="items-center gap-gutter-xs">
              <Text className="font-display text-headline-lg text-on-surface">
                {user.fullName}
              </Text>
              <Text className="font-body text-body-md text-on-surface-variant">
                {user.email}
              </Text>
            </View>
            {hasDocument ? (
              <Badge className="border-transparent bg-success-container">
                <Text className="font-label text-label-sm uppercase text-on-success-container">
                  {t('profile.verified')}
                </Text>
              </Badge>
            ) : null}
          </View>
        }
      >
        <View className="gap-gutter-xl px-page-margin pb-gutter-xl">
          <View className="gap-gutter-sm">
            <Text className="px-gutter-xs font-label text-label-md text-on-surface-variant">
              {t('profile.details')}
            </Text>
            <Card className="gap-0 rounded-md border-surface-container-high bg-surface-container py-0 shadow-none">
              <DetailRow label={t('profile.fullName')} value={user.fullName} />
              <Separator className="bg-surface-container-high" />
              <DetailRow label={t('profile.email')} value={user.email} />
              <Separator className="bg-surface-container-high" />
              <DetailRow label={t('profile.phone')} value={phone} mono />
            </Card>
          </View>
          <View className="gap-gutter-sm">
            <Text className="px-gutter-xs font-label text-label-md text-on-surface-variant">
              {t('profile.license')}
            </Text>
            <Card className="gap-gutter-md rounded-md border-surface-container-high bg-surface-container p-gutter-lg py-gutter-lg shadow-none">
              <View className="flex-row items-center justify-between rounded border border-surface-container-high bg-surface p-gutter-md">
                <View className="flex-row items-center gap-gutter-md">
                  <View className="h-9 w-12 items-center justify-center rounded-sm bg-surface-container-high">
                    <MaterialIcons name="badge" size={22} color="#FFAA00" />
                  </View>
                  <Text className="font-body text-body-md text-on-surface">
                    {hasDocument
                      ? t('profile.licenseOnFile')
                      : t('profile.licenseMissing')}
                  </Text>
                </View>
                {hasDocument ? (
                  <MaterialIcons name="check-circle" size={22} color="#21C45D" />
                ) : null}
              </View>
              <Button
                className="h-auto w-full bg-surface-container-high shadow-none"
                onPress={() => licenseSheetRef.current?.present()}
                disabled={actions.licenseBusy}
              >
                <MaterialIcons name="photo-camera" size={18} color="#FFFFFF" />
                <Text className="font-headline text-label-lg text-on-surface">
                  {licenseButtonLabel(
                    actions.licenseBusy,
                    hasDocument,
                    t,
                  )}
                </Text>
              </Button>
              {actions.licenseError ? (
                <Text className="font-body text-body-sm text-error">
                  {actions.licenseError}
                </Text>
              ) : null}
            </Card>
          </View>
          <PrimaryButton
            label={t('profile.edit')}
            onPress={actions.openEdit}
          />
        </View>
      </Screen>
      <ProfileEditSheet actions={actions} />
      <LicenseSourceSheet
        ref={licenseSheetRef}
        title={t('profile.license')}
        cameraLabel={t('profile.camera')}
        libraryLabel={t('profile.library')}
        onCamera={() => actions.pickLicense('camera')}
        onLibrary={() => actions.pickLicense('library')}
      />
    </>
  );
}

function licenseButtonLabel(
  busy: boolean,
  hasDocument: boolean,
  t: (key: string) => string,
) {
  if (busy) return t('profile.uploading');
  if (hasDocument) return t('profile.replace');
  return t('profile.upload');
}

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <View className="flex-row items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md">
      <Text className="font-body text-body-md text-on-surface-variant">
        {label}
      </Text>
      <Text
        className={
          mono
            ? 'font-mono text-mono-md text-on-surface'
            : 'font-title text-title-md text-on-surface'
        }
      >
        {value}
      </Text>
    </View>
  );
}
