import { useCurrentAgency, useUpdateBillingCycle } from '@rentflow/client';
import type { BillingCycle } from '@rentflow/shared';
import { addUtcDays } from '@rentflow/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { QueryBody } from '@/components/feedback.js';
import { PageFrame, PageHeader, PageScroll } from '@/components/status.js';
import { PlanCards } from './plan-cards.js';

export function AgencyPlanPage() {
  const { t } = useTranslation();
  const agency = useCurrentAgency();
  const save = useUpdateBillingCycle();
  const [cycle, setCycle] = useState<BillingCycle | null>(null);
  const data = agency.data;
  const selected = cycle ?? data?.billingCycle ?? 'MONTHLY';

  return (
    <PageFrame>
      <PageHeader title={t('plan.officeTitle')} description={t('plan.cash')} />
      <PageScroll>
        <QueryBody
          isLoading={agency.isLoading}
          isError={agency.isError}
          errorMessage={agency.error ? String(agency.error) : undefined}
          isEmpty={false}
          loadingLabel={t('plan.loading')}
          emptyTitle=""
          emptyDescription=""
        >
          {data ? (
            <div className="flex flex-col gap-gutter-xl">
              <p className="font-headline text-title-md">
                {t(`plan.name.${data.plan}`)}
              </p>
              {data.planEndsAt ? (
                <p>{t('plan.paidUntil', { date: data.planEndsAt })}</p>
              ) : null}
              {data.billingStatus === 'GRACE' && data.planEndsAt ? (
                <p>
                  {t('plan.grace', { date: addUtcDays(data.planEndsAt, 7) })}
                </p>
              ) : null}
              <ul className="grid gap-gutter-sm sm:grid-cols-2">
                <li>
                  {t('plan.usedCars', {
                    used: data.vehicleCount,
                    cap: data.vehicleCap,
                  })}
                </li>
                <li>
                  {t('plan.usedStaff', {
                    used: data.staffCount,
                    cap: data.staffCap,
                  })}
                </li>
                <li>
                  {t('plan.usedBoosts', {
                    used: data.boostCount,
                    cap: data.boostCap,
                  })}
                </li>
                <li>
                  {t('plan.usedDeals', {
                    used: data.dealCount,
                    cap: data.dealCap,
                  })}
                </li>
                <li>
                  {t('plan.usedCampaigns', {
                    used: data.campaignCount,
                    cap: data.campaignCap,
                  })}
                </li>
              </ul>
              <PlanCards
                cycle={selected}
                current={data.plan}
                onCycle={(next) => {
                  setCycle(next);
                  save.mutate(next);
                }}
              />
              <p>{t('plan.contact')}</p>
            </div>
          ) : null}
        </QueryBody>
      </PageScroll>
    </PageFrame>
  );
}
