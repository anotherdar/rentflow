import { MaterialIcons } from '@expo/vector-icons';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SignatureInk } from 'react-native-signature-ink';
import { LicenseSourceSheet } from '@/components/license-source-sheet';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { useContractSign } from '@/features/contracts/use-contract-sign';

function reservationParam(value: string | string[] | undefined) {
  if (typeof value === 'string' && value) return value;
  if (Array.isArray(value) && value[0]) return value[0];
  return undefined;
}

export function ContractSignScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id?: string }>();
  const reservationId = reservationParam(params.id);
  const sign = useContractSign(reservationId);
  const licenseSheetRef = useRef<BottomSheetModal>(null);

  if (!reservationId || sign.isError) {
    return (
      <Screen header={<SignHeader subtitle={null} />}>
        <View className="gap-gutter-md px-page-margin py-gutter-xl">
          <Text className="font-body text-body-md text-on-surface-variant">
            {t('contract.missing')}
          </Text>
          <PrimaryButton label={t('contract.retry')} onPress={sign.refetch} />
        </View>
      </Screen>
    );
  }

  if (sign.isLoading || !sign.reservation) {
    return (
      <Screen header={<SignHeader subtitle={null} />}>
        <View className="gap-gutter-md px-page-margin py-gutter-xl">
          <Skeleton className="h-28 w-full rounded-md bg-surface-container-high" />
          <Skeleton className="h-40 w-full rounded-md bg-surface-container-high" />
        </View>
      </Screen>
    );
  }

  if (sign.reservation.status !== 'APPROVED') {
    return (
      <Screen header={<SignHeader subtitle={null} />}>
        <View className="gap-gutter-md px-page-margin py-gutter-xl">
          <Text className="font-body text-body-md text-on-surface-variant">
            {t('contract.notApproved')}
          </Text>
        </View>
      </Screen>
    );
  }

  const vehicle = `${sign.reservation.vehicle.brand} ${sign.reservation.vehicle.model}`;
  const subtitle = `#${reservationId.slice(0, 8).toUpperCase()} · ${vehicle}`;

  return (
    <>
      <Screen header={<SignHeader subtitle={subtitle} />}>
        <View className="flex-1 justify-between gap-gutter-xl px-page-margin py-gutter-xl">
          <View className="gap-gutter-lg">
            <View className="gap-gutter-sm">
              <Text className="font-title text-title-md text-on-surface">
                {t('contract.terms')}
              </Text>
              <Card className="gap-gutter-sm rounded-md border-outline-variant bg-surface-container p-gutter-lg py-gutter-lg shadow-none">
                <Text className="font-body text-body-md text-on-surface-variant">
                  {sign.termsBody}
                </Text>
              </Card>
            </View>
            {!sign.hasProfileLicense ? (
              <View className="gap-gutter-sm">
                <Text className="font-title text-title-md text-on-surface">
                  {t('contract.verify')}
                </Text>
                <Button
                  className="h-auto w-full border border-outline-variant bg-surface-container shadow-none"
                  onPress={() => licenseSheetRef.current?.present()}
                >
                  <MaterialIcons
                    name="photo-camera"
                    size={18}
                    color="#FFAA00"
                  />
                  <Text className="font-headline text-label-lg text-on-surface">
                    {sign.licenseLabel
                      ? t('contract.licenseAttached', {
                          name: sign.licenseLabel,
                        })
                      : t('contract.upload')}
                  </Text>
                </Button>
              </View>
            ) : null}
            <View className="gap-gutter-sm">
              <View className="flex-row items-center justify-between">
                <Text className="font-title text-title-md text-on-surface">
                  {t('contract.signature')}
                </Text>
                <Button
                  className="h-auto bg-surface-container-high px-gutter-md py-gutter-xs shadow-none"
                  onPress={sign.clearSignature}
                >
                  <Text className="font-headline text-label-md text-on-surface">
                    {t('contract.clear')}
                  </Text>
                </Button>
              </View>
              <View className="h-40 overflow-hidden rounded-md border border-outline-variant bg-signature-canvas">
                <SignatureInk
                  ref={sign.signatureRef}
                  style={{ flex: 1 }}
                  backgroundColor="#FFFFFF"
                  penColor="#121212"
                  showToolbar={false}
                  showBaseline
                  onBegin={() => sign.setHasInk(true)}
                  onChange={(event) => {
                    sign.setHasInk(!event.isEmpty);
                  }}
                />
                {!sign.hasInk ? (
                  <View
                    pointerEvents="none"
                    className="absolute inset-0 items-center justify-center"
                  >
                    <Text className="font-body text-body-md text-outline">
                      {t('contract.signHere')}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          </View>
          <View className="pb-gutter-md">
            <PrimaryButton
              label={
                sign.isPending ? t('contract.submitting') : t('contract.accept')
              }
              onPress={() => {
                void sign.submit();
              }}
            />
          </View>
        </View>
      </Screen>
      <LicenseSourceSheet
        ref={licenseSheetRef}
        title={t('contract.verify')}
        cameraLabel={t('contract.camera')}
        libraryLabel={t('contract.library')}
        onCamera={() => sign.pickLicense('camera')}
        onLibrary={() => sign.pickLicense('library')}
      />
    </>
  );
}

function SignHeader({ subtitle }: { subtitle: string | null }) {
  const { t } = useTranslation();

  return (
    <View className="bg-surface px-page-margin pb-gutter-md pt-gutter-xl">
      <View className="flex-row items-center justify-between gap-gutter-md">
        <View className="flex-row items-center gap-gutter-md">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('contract.back')}
            onPress={() => router.back()}
            className="h-10 w-10 items-center justify-center rounded border border-outline-variant bg-surface-container"
          >
            <MaterialIcons name="arrow-back" size={22} color="#FFFFFF" />
          </Pressable>
          <View>
            <Text className="font-display text-headline-md text-on-surface">
              {t('contract.title')}
            </Text>
            {subtitle ? (
              <Text className="font-mono text-mono-md text-on-surface-variant">
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        <Badge className="border-transparent bg-success-container">
          <Text className="font-label text-label-sm uppercase text-on-success-container">
            {t('contract.approved')}
          </Text>
        </Badge>
      </View>
    </View>
  );
}
