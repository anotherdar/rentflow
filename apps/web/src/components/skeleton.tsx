import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn.js';

export function Bone({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'skeleton block rounded-sm bg-surface-container-high',
        className,
      )}
    />
  );
}

export function SkeletonRegion({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={cn('flex flex-col gap-gutter-lg', className)}
    >
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

function MetricBones() {
  return (
    <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 xl:grid-cols-5">
      {Array.from({ length: 5 }, (_, index) => (
        <div
          key={index}
          className="flex flex-col gap-gutter-md rounded-md border border-surface-container-high bg-surface-container p-gutter-lg"
        >
          <Bone className="h-3 w-24" />
          <Bone className="h-8 w-16" />
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  const { t } = useTranslation();
  return (
    <SkeletonRegion label={t('dashboard.loading')}>
      <MetricBones />
      <div className="rounded-md border border-surface-container-high bg-surface-container p-gutter-lg">
        <Bone className="mb-gutter-md h-4 w-40" />
        <Bone className="h-3 w-full rounded-full" />
      </div>
      <ListSkeleton label="" columns={6} nested />
    </SkeletonRegion>
  );
}

export function ListSkeleton({
  label,
  columns = 5,
  nested = false,
}: {
  label: string;
  columns?: number;
  nested?: boolean;
}) {
  const body = (
    <>
      <div className="hidden overflow-hidden rounded-md border border-surface-container-high bg-surface-container lg:block">
        {Array.from({ length: 6 }, (_, row) => (
          <div
            key={row}
            className="flex items-center gap-gutter-lg border-b border-surface-container-high px-gutter-lg py-gutter-md last:border-b-0"
          >
            {Array.from({ length: columns }, (_, column) => (
              <Bone
                key={column}
                className={column === 0 ? 'h-4 w-20' : 'h-4 flex-1'}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-gutter-md lg:hidden">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="flex flex-col gap-gutter-sm rounded-md border border-surface-container-high bg-surface-container p-gutter-lg"
          >
            <Bone className="h-5 w-2/3" />
            <Bone className="h-4 w-1/2" />
            <Bone className="h-4 w-full" />
            <Bone className="mt-gutter-xs h-8 w-28" />
          </div>
        ))}
      </div>
    </>
  );

  if (nested) return body;
  return <SkeletonRegion label={label}>{body}</SkeletonRegion>;
}

export function ProfileSkeleton() {
  const { t } = useTranslation();
  return (
    <SkeletonRegion label={t('profile.loading')} className="mx-auto max-w-2xl">
      <Bone className="h-7 w-48" />
      <Bone className="h-4 w-72 max-w-full" />
      <div className="flex flex-col gap-gutter-md rounded-md border border-surface-container-high bg-surface-container p-gutter-lg">
        <Bone className="h-6 w-40" />
        <Bone className="h-10 w-full" />
        <Bone className="h-10 w-full" />
        <Bone className="h-10 w-32 self-end" />
      </div>
      <div className="flex flex-col gap-gutter-md rounded-md border border-surface-container-high bg-surface-container p-gutter-lg">
        <Bone className="h-6 w-48" />
        <Bone className="h-10 w-full" />
        <Bone className="h-10 w-full" />
        <Bone className="h-10 w-36 self-end" />
      </div>
    </SkeletonRegion>
  );
}

export function DetailSkeleton({ label }: { label: string }) {
  return (
    <SkeletonRegion label={label}>
      <Bone className="h-4 w-24" />
      <Bone className="h-5 w-3/4" />
      <Bone className="h-4 w-1/2" />
      <Bone className="h-32 w-full" />
      <Bone className="h-24 w-full" />
    </SkeletonRegion>
  );
}

export function ShellSkeleton() {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex min-h-screen bg-surface text-on-surface"
    >
      <span className="sr-only">{t('nav.checking')}</span>
      <div className="hidden w-64 shrink-0 flex-col gap-gutter-md border-r border-surface-container-high bg-surface-container p-gutter-lg lg:flex">
        <Bone className="h-9 w-36" />
        {Array.from({ length: 6 }, (_, index) => (
          <Bone key={index} className="h-10 w-full" />
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-surface-container-high px-gutter-lg py-gutter-md lg:hidden">
          <Bone className="h-9 w-32" />
          <Bone className="size-8 rounded" />
        </div>
        <div className="flex flex-col gap-gutter-lg p-gutter-lg pb-24 lg:p-section">
          <Bone className="h-8 w-56 max-w-full" />
          <Bone className="h-4 w-72 max-w-full" />
          <MetricBones />
        </div>
        <div className="fixed inset-x-0 bottom-0 grid h-16 grid-cols-5 border-t border-surface-container-high bg-surface lg:hidden">
          {Array.from({ length: 5 }, (_, index) => (
            <Bone key={index} className="m-auto h-8 w-10" />
          ))}
        </div>
      </div>
    </div>
  );
}
