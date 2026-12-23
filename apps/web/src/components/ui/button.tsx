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
          'bg-surface-container-high text-on-surface hover:bg-outline-variant',
        secondary:
          'bg-surface-container-high text-on-surface hover:bg-outline-variant',
        ghost:
          'bg-transparent text-on-surface hover:bg-surface-container-high',
        destructive: 'bg-error text-on-error hover:opacity-90',
        success: 'bg-success text-on-success hover:opacity-90',
        link: 'bg-surface-container-high text-on-surface hover:bg-outline-variant',
      },
      size: {
        default: 'px-gutter-lg py-gutter-sm text-label-lg',
        xs: 'px-gutter-sm py-gutter-xs text-label-sm',
        sm: 'px-gutter-md py-gutter-xs text-label-sm',
        lg: 'px-gutter-xl py-gutter-lg text-label-lg',
        icon: 'size-8',
        'icon-xs': 'size-6',
        'icon-sm': 'size-8',
        'icon-lg': 'size-10',
      },
    },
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
      {loading ? <Spinner aria-hidden="true" role="presentation" /> : children}
    </ButtonPrimitive>
  );
}

export { Button, buttonVariants };
