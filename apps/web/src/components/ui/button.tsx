import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn.js';
import { Spinner } from '@/components/ui/spinner.js';

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-gutter-xs rounded-md border border-transparent font-headline whitespace-nowrap shadow-none transition-colors duration-100 ease-out outline-none select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary text-on-primary hover:bg-primary-hover',
        outline:
          'border-surface-container-high bg-transparent text-on-surface hover:bg-surface-container-high',
        secondary:
          'border-outline-variant bg-surface-container-high text-on-surface hover:bg-outline-variant',
        ghost:
          'border-transparent bg-transparent text-on-surface hover:bg-surface-container-high',
        destructive:
          'border-surface-container-high bg-surface text-error hover:bg-surface-container-high',
        success:
          'border-transparent bg-success-container text-on-success-container hover:opacity-90',
        link: 'border-transparent bg-transparent text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'px-gutter-lg py-gutter-sm text-label-lg',
        xs: 'rounded px-gutter-sm py-gutter-xs text-label-sm',
        sm: 'rounded px-gutter-md py-gutter-xs text-label-sm',
        lg: 'px-gutter-xl py-gutter-lg text-label-lg',
        icon: 'size-8 rounded',
        'icon-xs': 'size-6 rounded',
        'icon-sm': 'size-8 rounded',
        'icon-lg': 'size-10 rounded',
      },
    },
    compoundVariants: [
      {
        variant: 'link',
        class: 'h-auto rounded-none px-0 py-0 text-label-md',
      },
    ],
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

function Button({
  className,
  variant = 'default',
  size = 'default',
  loading = false,
  disabled,
  children,
  ...props
}: ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    loading?: boolean;
  }) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <Spinner aria-hidden="true" role="presentation" />
      ) : (
        children
      )}
    </ButtonPrimitive>
  );
}

export { Button, buttonVariants };
