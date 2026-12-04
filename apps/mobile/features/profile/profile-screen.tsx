import { View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';

export function ProfileScreen() {
  const { t } = useTranslation();

  return (
    <Screen
      edges={['top', 'left', 'right']}
      tab="profile"
      header={
        <View className="items-center gap-gutter-md bg-surface px-page-margin pb-gutter-lg pt-gutter-xl">
          <Avatar
            className="h-20 w-20 border border-surface-container-high bg-surface-container"
            alt={t('profile.verified')}
          >
            <AvatarFallback className="bg-surface-container">
              <MaterialIcons name="person" size={36} color="#FFAA00" />
            </AvatarFallback>
          </Avatar>
          <View className="items-center gap-gutter-xs">
            <Text className="font-display text-headline-lg text-on-surface">
              Alex Mercer
            </Text>
            <Text className="font-body text-body-md text-on-surface-variant">
              alex.mercer@rentflow.io
            </Text>
          </View>
          <Badge className="border-transparent bg-success-container">
            <Text className="font-label text-label-sm uppercase text-on-success-container">
              {t('profile.verified')}
            </Text>
          </Badge>
        </View>
      }
    >
      <View className="gap-gutter-xl px-page-margin pb-gutter-xl">
        <View className="gap-gutter-sm">
          <Text className="px-gutter-xs font-label text-label-md text-on-surface-variant">
            {t('profile.details')}
          </Text>
          <Card className="gap-0 rounded-md border-surface-container-high bg-surface-container py-0 shadow-none">
            <DetailRow label={t('profile.fullName')} value="Alex Mercer" />
            <Separator className="bg-surface-container-high" />
            <DetailRow
              label={t('profile.email')}
              value="alex.mercer@rentflow.io"
            />
            <Separator className="bg-surface-container-high" />
            <DetailRow
              label={t('profile.phone')}
              value="+1 (415) 555-0194"
              mono
            />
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
                <View className="gap-gutter-xs">
                  <Text className="font-mono text-mono-md text-on-surface">
                    DL-9482-CA
                  </Text>
                  <Text className="font-body text-body-sm text-on-surface-variant">
                    {t('profile.expires')}
                  </Text>
                </View>
              </View>
              <MaterialIcons name="check-circle" size={22} color="#21C45D" />
            </View>
            <Button className="h-auto w-full bg-surface-container-high shadow-none">
              <MaterialIcons name="photo-camera" size={18} color="#FFFFFF" />
              <Text className="font-headline text-label-lg text-on-surface">
                {t('profile.replace')}
              </Text>
            </Button>
          </Card>
        </View>
        <PrimaryButton label={t('profile.edit')} />
      </View>
    </Screen>
  );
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
