import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn.js';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-gutter-xs rounded-md font-headline shadow-none transition-colors duration-100 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-on-primary hover:bg-primary-hover',
        secondary:
          'border border-surface-container-high bg-surface-container-high text-on-surface hover:bg-outline-variant',
        ghost:
          'border border-surface-container-high bg-surface text-on-surface hover:bg-surface-container-high',
        danger:
          'border border-surface-container-high bg-surface text-error hover:bg-surface-container-high',
        success:
          'bg-success-container text-on-success-container hover:opacity-90',
      },
      size: {
        md: 'px-gutter-xl py-gutter-md text-label-lg',
        sm: 'rounded px-gutter-md py-gutter-xs text-label-sm',
        icon: 'size-9 rounded',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

export function Button({
  className,
  variant,
  size,
  asChild = false,
  type = 'button',
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      type={asChild ? undefined : type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
