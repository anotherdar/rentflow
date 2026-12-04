import { useEffect } from 'react';
import { Pressable, type PressableProps } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { motionDuration, stateChange } from '@/lib/motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type StatePressableProps = PressableProps & {
  className?: string;
  active?: boolean;
  activeColor?: string;
  idleColor?: string;
};

export function StatePressable({
  className,
  active = false,
  activeColor = '#FFAA00',
  idleColor = '#1E1E1E',
  children,
  ...props
}: StatePressableProps) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(active ? 1 : 0);
  const duration = motionDuration(reduceMotion, stateChange.duration);

  useEffect(() => {
    progress.value = withTiming(active ? 1 : 0, {
      duration,
      easing: stateChange.easing,
    });
  }, [active, duration, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [idleColor, activeColor],
    ),
  }));

  return (
    <AnimatedPressable style={animatedStyle} className={className} {...props}>
      {children}
    </AnimatedPressable>
  );
}
