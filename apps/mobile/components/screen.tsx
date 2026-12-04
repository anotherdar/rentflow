import type { ReactNode } from 'react';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { FadeSurface } from '@/components/motion/fade-surface';

type ScreenProps = {
  children: ReactNode;
  footer?: ReactNode;
  edges?: Edge[];
  scroll?: boolean;
};

export function Screen({
  children,
  footer,
  edges = ['top', 'right', 'bottom', 'left'],
  scroll = true,
}: ScreenProps) {
  const body = scroll ? (
    <KeyboardAwareScrollView
      bottomOffset={24}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ flexGrow: 1 }}
    >
      {children}
    </KeyboardAwareScrollView>
  ) : (
    <View className="flex-1">{children}</View>
  );

  return (
    <FadeSurface>
      <SafeAreaView edges={edges} className="flex-1 bg-surface">
        {body}
        {footer}
      </SafeAreaView>
    </FadeSurface>
  );
}
