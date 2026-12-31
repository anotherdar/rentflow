import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/ui/text';
import { motionDuration, stateChange } from '@/lib/motion';
import { scrollTabToTop } from '@/lib/tab-scroll';

const tabs = [
  { name: 'explore', icon: 'directions-car' },
  { name: 'agencies', icon: 'storefront' },
  { name: 'contracts', icon: 'description' },
  { name: 'profile', icon: 'person' },
  { name: 'settings', icon: 'settings' },
] as const;

type AppTabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
};

export function AppTabBar({ state, navigateToTab }: AppTabBarProps) {
  const { t } = useTranslation();

  return (
    <View className="border-t border-surface-container-high bg-surface">
      <View className="h-16 flex-row px-gutter-xs">
        {tabs.map((tab) => {
          const routeIndex = state.routes.findIndex(
            (route) => route.name === tab.name,
          );
          const route = state.routes[routeIndex];
          const selected = state.index === routeIndex;
          return (
            <TabItem
              key={tab.name}
              label={t(`tabs.${tab.name}`)}
              icon={tab.icon}
              selected={selected}
              onPress={() => {
                if (!route) return;
                if (selected) {
                  scrollTabToTop(tab.name);
                  return;
                }
                navigateToTab(route.key);
              }}
            />
          );
        })}
      </View>
    </View>
  );
}

function TabItem({
  label,
  icon,
  selected,
  onPress,
}: {
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  selected: boolean;
  onPress: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  const duration = motionDuration(reduceMotion, stateChange.duration);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={animatedStyle} className="flex-1">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={onPress}
        onPressIn={() => {
          opacity.value = withTiming(0.7, {
            duration,
            easing: stateChange.easing,
          });
        }}
        onPressOut={() => {
          opacity.value = withTiming(1, {
            duration,
            easing: stateChange.easing,
          });
        }}
        className="flex-1 items-center justify-center gap-gutter-xs"
      >
        <MaterialIcons
          name={icon}
          size={22}
          color={selected ? '#FFAA00' : '#ADABAA'}
        />
        <Text
          className={
            selected
              ? 'font-headline text-label-sm text-primary'
              : 'font-label text-label-sm text-on-surface-variant'
          }
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
