import { MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { motionDuration, stateChange } from '@/lib/motion';

type IconName = ComponentProps<typeof MaterialIcons>['name'];

type ActionButtonProps = {
  label: string;
  onPress?: () => void;
  icon?: IconName;
  disabled?: boolean;
};

type Tone = 'primary' | 'secondary' | 'destructive';

const toneClass: Record<Tone, string> = {
  primary: 'bg-primary',
  secondary: 'border border-surface-container-high bg-surface-container-high',
  destructive: 'border border-surface-container-high bg-surface-container',
};

const toneText: Record<Tone, string> = {
  primary: 'text-on-primary',
  secondary: 'text-on-surface',
  destructive: 'text-error',
};

const toneIcon: Record<Tone, string> = {
  primary: '#121212',
  secondary: '#FFFFFF',
  destructive: '#FF5451',
};

function ActionButton({
  label,
  onPress,
  icon,
  disabled,
  tone,
}: ActionButtonProps & { tone: Tone }) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  const duration = motionDuration(reduceMotion, stateChange.duration);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Button
        className={`h-auto w-full rounded-md px-gutter-xl py-gutter-lg shadow-none ${toneClass[tone]}`}
        disabled={disabled}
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
        {icon ? (
          <MaterialIcons name={icon} size={18} color={toneIcon[tone]} />
        ) : null}
        <Text className={`font-headline text-label-lg ${toneText[tone]}`}>
          {label}
        </Text>
      </Button>
    </Animated.View>
  );
}

export function PrimaryButton(props: ActionButtonProps) {
  return <ActionButton {...props} tone="primary" />;
}

export function SecondaryButton(
  props: ActionButtonProps & { destructive?: boolean },
) {
  const { destructive, ...rest } = props;
  return (
    <ActionButton {...rest} tone={destructive ? 'destructive' : 'secondary'} />
  );
}
