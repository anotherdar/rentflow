import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '@/components/confirm-dialog.js';
import { QueryBody } from '@/components/feedback.js';
import { ListSkeleton } from '@/components/skeleton.js';
import { PageFrame, PageHeader, PageScroll } from '@/components/status.js';
import { errorMessage } from '@/lib/error-message.js';
import { AgencyRecords } from './agency-records.js';
import { useOwnerAgenciesPage } from './use-owner-agencies-page.js';

export function OwnerAgenciesPage() {
  const { t } = useTranslation();
  const {
    agencies,
    rows,
    suspending,
    setSuspending,
    restoring,
    setRestoring,
    suspend,
    restore,
  } = useOwnerAgenciesPage();

  return (
    <PageFrame>
      <PageHeader
        title={t('owner.agenciesTitle')}
        description={t('owner.agenciesDescription')}
      />
      <PageScroll>
        <QueryBody
          isLoading={agencies.isLoading}
          isError={agencies.isError}
          errorMessage={
            agencies.error ? errorMessage(agencies.error) : undefined
          }
          isEmpty={!agencies.isLoading && rows.length === 0}
          loadingLabel={t('owner.agenciesLoading')}
          skeleton={
            <ListSkeleton label={t('owner.agenciesLoading')} columns={6} />
          }
          emptyTitle={t('owner.agenciesEmptyTitle')}
          emptyDescription={t('owner.agenciesEmpty')}
          onRetry={() => void agencies.refetch()}
        >
          <AgencyRecords
            rows={rows}
            actions
            onSuspend={setSuspending}
            onRestore={setRestoring}
          />
        </QueryBody>
      </PageScroll>
      <ConfirmDialog
        open={suspending !== null}
        title={t('owner.suspendAgencyTitle')}
        description={
          suspending
            ? t('owner.suspendAgencyDescription', { name: suspending.name })
            : ''
        }
        confirmLabel={t('owner.suspend')}
        pending={suspend.isPending}
        onConfirm={() => {
          if (suspending) suspend.mutate(suspending.id);
        }}
        onOpenChange={(open) => {
          if (!open) {
            setSuspending(null);
            suspend.reset();
          }
        }}
      />
      <ConfirmDialog
        open={restoring !== null}
        title={t('owner.restoreAgencyTitle')}
        description={
          restoring
            ? t('owner.restoreAgencyDescription', { name: restoring.name })
            : ''
        }
        confirmLabel={t('owner.restore')}
        confirmVariant="default"
        pending={restore.isPending}
        onConfirm={() => {
          if (restoring) restore.mutate(restoring.id);
        }}
        onOpenChange={(open) => {
          if (!open) {
            setRestoring(null);
            restore.reset();
          }
        }}
      />
    </PageFrame>
  );
}
