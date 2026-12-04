import { Image } from 'react-native';
import mark from '../assets/images/icon.png';

type BrandMarkProps = {
  size?: 'sm' | 'md' | 'lg';
};

const sizes = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-20 w-20 rounded-lg',
};

export function BrandMark({ size = 'md' }: BrandMarkProps) {
  return (
    <Image
      accessibilityIgnoresInvertColors
      source={mark}
      className={`${sizes[size]} rounded bg-surface-container`}
    />
  );
}
