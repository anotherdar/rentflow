import type { ReactNode } from 'react';
import { RefreshControl, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { FadeSurface } from '@/components/motion/fade-surface';
import { useTabScroll } from '@/lib/tab-scroll';

type ScreenProps = {
  children: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  edges?: Edge[];
  scroll?: boolean;
  tab?: string;
  refreshing?: boolean;
  onRefresh?: () => void;
};

export function Screen({
  children,
  header,
  footer,
  edges = ['top', 'right', 'bottom', 'left'],
  scroll = true,
  tab,
  refreshing = false,
  onRefresh,
}: ScreenProps) {
  const scrollRef = useTabScroll(tab);
  const body = scroll ? (
    <KeyboardAwareScrollView
      ref={scrollRef}
      bottomOffset={24}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ flexGrow: 1 }}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#ADABAA"
            colors={['#ADABAA']}
          />
        ) : undefined
      }
    >
      {children}
    </KeyboardAwareScrollView>
  ) : (
    <View className="flex-1">{children}</View>
  );

  return (
    <FadeSurface>
      <SafeAreaView edges={edges} className="flex-1 bg-surface">
        {header}
        {body}
        {footer}
      </SafeAreaView>
    </FadeSurface>
  );
}
