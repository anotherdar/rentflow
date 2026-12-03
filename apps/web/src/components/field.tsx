import type { ComponentProps, ReactNode } from 'react';
import {
  Field as FieldRoot,
  FieldError,
  FieldLabel,
} from '@/components/ui/field.js';
import { Input } from '@/components/ui/input.js';
import { NativeSelect } from '@/components/ui/native-select.js';
import { Textarea } from '@/components/ui/textarea.js';
import { cn } from '@/lib/cn.js';

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <FieldRoot
      data-invalid={error ? true : undefined}
      className="gap-gutter-xs"
    >
      <FieldLabel className="w-full flex-col items-stretch gap-gutter-xs font-body text-label-md text-on-surface-variant">
        {label}
        {children}
      </FieldLabel>
      <FieldError className="font-body text-body-sm text-error">
        {error}
      </FieldError>
    </FieldRoot>
  );
}

export function Select({
  className,
  ...props
}: ComponentProps<typeof NativeSelect>) {
  return <NativeSelect className={cn('w-full', className)} {...props} />;
}

export { Input, Textarea };
