import * as React from 'react';
import { cn } from '@/lib/cn.js';

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'flex field-sizing-content min-h-16 w-full resize-none rounded border border-surface-container-high bg-surface px-gutter-md py-gutter-sm font-body text-body-md text-on-surface shadow-none outline-none placeholder:text-on-surface-variant focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive',
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
