import { Image, View } from 'react-native';
import { Text } from '@/components/ui/text';

function agencyInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return '';
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  const second = parts[1];
  if (!second) return first.slice(0, 2).toUpperCase();
  const firstLetter = first[0];
  const secondLetter = second[0];
  if (!firstLetter || !secondLetter) return first.slice(0, 2).toUpperCase();
  return `${firstLetter}${secondLetter}`.toUpperCase();
}

export function AgencyLogo({
  name,
  logoUrl,
  size,
}: {
  name: string;
  logoUrl: string | null;
  size: number;
}) {
  if (logoUrl) {
    return (
      <Image
        accessibilityIgnoresInvertColors
        source={{ uri: logoUrl }}
        resizeMode="cover"
        style={{ width: size, height: size, borderRadius: size >= 80 ? 12 : 8 }}
      />
    );
  }
  return (
    <View
      className="items-center justify-center bg-surface-container-high"
      style={{ width: size, height: size, borderRadius: size >= 80 ? 12 : 8 }}
    >
      <Text className="font-headline text-title-md text-on-surface">
        {agencyInitials(name)}
      </Text>
    </View>
  );
}
