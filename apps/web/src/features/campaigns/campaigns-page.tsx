import { useCurrentAgency } from '@rentflow/client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PremiumButton } from '@/components/premium-button.js';
import { UpsellDialog } from '@/components/upsell-dialog.js';
import { PageFrame, PageHeader, PageScroll } from '@/components/status.js';
import { planLocked, upsellKey } from '@/lib/plan-lock.js';

export function CampaignsPage() {
  const { t } = useTranslation();
  const agency = useCurrentAgency();
  const [upsell, setUpsell] = useState(false);
  const locked = planLocked(agency.data, 'campaigns');

  return (
    <PageFrame>
      <PageHeader
        title={t('campaigns.title')}
        description={t('campaigns.description')}
      />
      <PageScroll>
        <p className="mb-gutter-lg font-body text-body-md">
          {t('campaigns.cash')}
        </p>
        <p className="mb-gutter-lg font-body text-body-md">
          {t('plan.usedCampaigns', {
            used: agency.data?.campaignCount ?? 0,
            cap: agency.data?.campaignCap ?? 0,
          })}
        </p>
        <PremiumButton
          locked={locked}
          onClick={() => {
            if (locked) setUpsell(true);
          }}
        >
          {t('campaigns.action')}
        </PremiumButton>
      </PageScroll>
      <UpsellDialog
        open={upsell}
        message={t(upsellKey(agency.data?.plan ?? 'FREE', 'campaigns'))}
        onOpenChange={setUpsell}
      />
    </PageFrame>
  );
}
