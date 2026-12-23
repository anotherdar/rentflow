import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { i18n } from '@/lib/i18n';
import {
  CheckCircle2,
  CircleX,
  Info,
  TriangleAlert,
  X,
} from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Toaster as Sonner, toast } from 'sonner-native';

const kinds = {
  info: {
    bar: 'bg-[#3B82F6]',
    icon: 'text-[#3B82F6]',
    Icon: Info,
  },
  warning: {
    bar: 'bg-primary',
    icon: 'text-primary',
    Icon: TriangleAlert,
  },
  error: {
    bar: 'bg-[#EF4444]',
    icon: 'text-[#EF4444]',
    Icon: CircleX,
  },
  success: {
    bar: 'bg-[#22C55E]',
    icon: 'text-[#22C55E]',
    Icon: CheckCircle2,
  },
} as const;

type ToastKind = keyof typeof kinds;

type NotifyAction = {
  label: string;
  onPress: () => void;
};

type NotifyOptions = {
  description?: string;
  action?: NotifyAction;
  duration?: number;
};

function ToastBanner({
  id,
  kind,
  title,
  description,
  action,
}: {
  id: string | number;
  kind: ToastKind;
  title: string;
  description?: string;
  action?: NotifyAction;
}) {
  const { bar, icon, Icon: KindIcon } = kinds[kind];
  const alert = kind === 'error' || kind === 'warning';

  return (
    <View
      accessibilityRole={alert ? 'alert' : 'summary'}
      className="mx-gutter-lg w-auto flex-row items-stretch overflow-hidden rounded border border-surface-container-high bg-surface-container shadow-none"
    >
      <View accessible={false} className={cn('w-[3px] shrink-0', bar)} />
      <View className="min-w-0 flex-1 flex-row items-center gap-gutter-md px-gutter-md py-gutter-md">
        <Icon as={KindIcon} size={22} className={cn('shrink-0', icon)} />
        <View className="min-w-0 flex-1 gap-gutter-xs">
          <Text className="font-headline text-label-lg text-on-surface">
            {title}
          </Text>
          {description ? (
            <Text className="font-body text-body-sm text-on-surface-variant">
              {description}
            </Text>
          ) : null}
        </View>
        {action ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              action.onPress();
              toast.dismiss(id);
            }}
            className="shrink-0 rounded-full bg-primary px-gutter-md py-gutter-xs"
          >
            <Text className="font-headline text-label-sm text-on-primary">
              {action.label}
            </Text>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={i18n.t('common.close')}
          onPress={() => toast.dismiss(id)}
          className="h-7 w-7 shrink-0 items-center justify-center rounded"
        >
          <Icon as={X} size={18} className="text-on-surface-variant" />
        </Pressable>
      </View>
    </View>
  );
}

let toastSeq = 0;

function show(kind: ToastKind, title: string, options?: NotifyOptions) {
  const id = `rentflow-toast-${++toastSeq}`;
  return toast.custom(
    <ToastBanner
      id={id}
      kind={kind}
      title={title}
      description={options?.description}
      action={options?.action}
    />,
    { id, duration: options?.duration, unstyled: true },
  );
}

export const notify = {
  info: (title: string, options?: NotifyOptions) =>
    show('info', title, options),
  warning: (title: string, options?: NotifyOptions) =>
    show('warning', title, options),
  error: (title: string, options?: NotifyOptions) =>
    show('error', title, options),
  success: (title: string, options?: NotifyOptions) =>
    show('success', title, options),
};

export function AppToaster() {
  return (
    <Sonner
      theme="dark"
      position="top-center"
      gap={12}
      visibleToasts={4}
      offset={16}
      toastOptions={{ unstyled: true }}
    />
  );
}
