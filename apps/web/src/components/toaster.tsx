import { CheckCircle2, CircleX, Info, TriangleAlert, X } from 'lucide-react';
import { Toaster as Sonner, toast } from 'sonner';
import i18n from '@/i18n/index.js';
import { cn } from '@/lib/cn.js';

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
  onClick: () => void;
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
  const { bar, icon, Icon } = kinds[kind];
  const alert = kind === 'error' || kind === 'warning';

  return (
    <article
      role={alert ? 'alert' : 'status'}
      className="flex w-[380px] max-w-[calc(100vw-3rem)] items-stretch overflow-hidden rounded border border-surface-container-high bg-surface-container shadow-none"
    >
      <span aria-hidden="true" className={cn('w-[3px] shrink-0', bar)} />
      <div className="flex min-w-0 flex-1 items-center gap-gutter-md px-gutter-md py-gutter-md">
        <Icon
          aria-hidden="true"
          className={cn('mt-gutter-xs size-5 shrink-0', icon)}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-label-lg text-on-surface">
              {title}
            </h2>
            {action ? (
              <button
                type="button"
                onClick={() => {
                  action.onClick();
                  toast.dismiss(id);
                }}
                className={
                  kind === 'error'
                    ? 'shrink-0 font-label text-label-sm text-on-surface underline hover:text-primary'
                    : 'shrink-0 font-headline text-label-sm text-primary hover:underline'
                }
              >
                {action.label}
              </button>
            ) : null}
          </div>
          {description ? (
            <p className="text-balance font-body text-body-sm text-on-surface-variant">
              {description}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          aria-label={i18n.t('common.close')}
          onClick={() => toast.dismiss(id)}
          className="inline-flex size-6 shrink-0 items-center justify-center rounded text-on-surface-variant transition-colors duration-100 ease-out hover:bg-surface-container-high hover:text-on-surface"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
    </article>
  );
}

function show(kind: ToastKind, title: string, options?: NotifyOptions) {
  toast.custom(
    (id) => (
      <ToastBanner
        id={id}
        kind={kind}
        title={title}
        description={options?.description}
        action={options?.action}
      />
    ),
    { duration: options?.duration },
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
      position="bottom-right"
      gap={12}
      visibleToasts={4}
      offset={24}
      mobileOffset={16}
      expand
      toastOptions={{ unstyled: true }}
    />
  );
}
