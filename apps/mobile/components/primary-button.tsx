import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { motionDuration, stateChange } from '@/lib/motion';

type PrimaryButtonProps = {
  label: string;
  onPress?: () => void;
};

export function PrimaryButton({ label, onPress }: PrimaryButtonProps) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  const duration = motionDuration(reduceMotion, stateChange.duration);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Button
        className="h-auto w-full rounded-md bg-primary px-gutter-xl py-gutter-lg shadow-none"
        onPress={onPress}
        onPressIn={() => {
          opacity.value = withTiming(0.72, {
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
      >
        <Text className="font-headline text-label-lg text-on-primary">
          {label}
        </Text>
      </Button>
    </Animated.View>
  );
}
