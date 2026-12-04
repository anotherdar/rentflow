import { Easing } from 'react-native-reanimated';

export const stateChange = {
  duration: 100,
  easing: Easing.bezier(0, 0, 0.58, 1),
} as const;

export const surfaceEnter = {
  duration: 180,
  easing: Easing.bezier(0.2, 0, 0, 1),
} as const;

export function motionDuration(reduceMotion: boolean, duration: number) {
  if (reduceMotion) return 0;
  return duration;
}
