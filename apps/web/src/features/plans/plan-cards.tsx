import type { BillingCycle } from '@rentflow/shared';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';

const plans = ['FREE', 'FLEET', 'PLUS'] as const;

export function PlanCards({
  cycle,
  onCycle,
  current,
}: {
  cycle: BillingCycle;
  onCycle: (cycle: BillingCycle) => void;
  current?: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-gutter-xl">
      <div className="flex flex-wrap gap-gutter-sm">
        {(['MONTHLY', 'SEMIANNUAL', 'YEARLY'] as const).map((value) => (
          <Button
            key={value}
            variant={cycle === value ? 'default' : 'outline'}
            onClick={() => onCycle(value)}
          >
            {t(`plan.cycle.${value}`)}
          </Button>
        ))}
      </div>
      <div className="grid gap-gutter-lg lg:grid-cols-3">
        {plans.map((plan) => (
          <article
            key={plan}
            className="flex flex-col gap-gutter-md rounded-md border border-surface-container-high bg-surface-container p-gutter-lg"
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-title-md">
                {t(`plan.name.${plan}`)}
              </h2>
              {plan === 'FLEET' ? (
                <span className="rounded-full bg-primary-container px-gutter-sm py-gutter-xs font-body text-label-sm text-on-primary-container">
                  {t('plan.popular')}
                </span>
              ) : null}
              {current === plan ? (
                <span className="font-body text-label-sm text-primary">
                  {t('plan.current')}
                </span>
              ) : null}
            </div>
            <p className="font-body text-body-md text-on-surface-variant">
              {t(`plan.summary.${plan}`)}
            </p>
          </article>
        ))}
      </div>
      <table className="w-full text-left font-body text-body-md">
        <thead>
          <tr>
            <th className="py-gutter-sm">{t('plan.compare')}</th>
            {plans.map((plan) => (
              <th key={plan}>{t(`plan.name.${plan}`)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(['cars', 'staff', 'boosts', 'deals', 'campaigns'] as const).map(
            (row) => (
              <tr key={row} className="border-t border-surface-container-high">
                <td className="py-gutter-sm">{t(`plan.row.${row}`)}</td>
                {plans.map((plan) => (
                  <td key={plan}>{t(`plan.cell.${plan}.${row}`)}</td>
                ))}
              </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  );
}
