import { useEffect } from 'react';
import { type ViewProps } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { motionDuration, surfaceEnter } from '@/lib/motion';

type FadeSurfaceProps = ViewProps & {
  shift?: number;
  fill?: boolean;
};

export function FadeSurface({
  children,
  shift = 0,
  fill = true,
  className,
  ...props
}: FadeSurfaceProps) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(reduceMotion ? 1 : 0);
  const offset = useSharedValue(reduceMotion ? 0 : shift);

  useEffect(() => {
    const duration = motionDuration(reduceMotion, surfaceEnter.duration);
    opacity.value = withTiming(1, {
      duration,
      easing: surfaceEnter.easing,
    });
    offset.value = withTiming(0, {
      duration,
      easing: surfaceEnter.easing,
    });
  }, [offset, opacity, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: offset.value }],
  }));

  return (
    <Animated.View
      style={animatedStyle}
      className={fill ? `flex-1 ${className ?? ''}` : className}
      {...props}
    >
      {children}
    </Animated.View>
  );
}
