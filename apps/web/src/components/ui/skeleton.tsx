import { cn } from '@/lib/cn.js';

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        'skeleton rounded-sm bg-surface-container-high motion-reduce:animate-none',
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
