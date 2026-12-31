import {
  useCreateDeal,
  useCurrentAgency,
  useDeals,
  useDeleteDeal,
  useUpdateDeal,
  useVehicles,
} from '@rentflow/client';
import { utcToday, type VehicleDeal } from '@rentflow/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PremiumButton } from '@/components/premium-button.js';
import { QueryBody } from '@/components/feedback.js';
import { UpsellDialog } from '@/components/upsell-dialog.js';
import {
  PageFrame,
  PageHeader,
  PageScroll,
  Panel,
} from '@/components/status.js';
import { Button } from '@/components/ui/button.js';
import { planLocked, upsellKey } from '@/lib/plan-lock.js';

export function DealsPage() {
  const { t } = useTranslation();
  const agency = useCurrentAgency();
  const deals = useDeals();
  const vehicles = useVehicles();
  const create = useCreateDeal();
  const update = useUpdateDeal();
  const remove = useDeleteDeal();
  const [upsell, setUpsell] = useState(false);
  const [editing, setEditing] = useState<VehicleDeal | null>(null);
  const locked = planLocked(agency.data, 'deals');
  const today = utcToday();

  return (
    <PageFrame>
      <PageHeader title={t('deals.title')} description={t('deals.description')} />
      <PageScroll>
        <form
          key={editing?.id ?? 'new'}
          className="mb-gutter-lg grid gap-gutter-md rounded-md border border-surface-container-high bg-surface-container p-gutter-lg sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!editing && locked) {
              setUpsell(true);
              return;
            }
            const form = new FormData(event.currentTarget);
            const body = {
              vehicleId: String(form.get('vehicleId')),
              percentOff: Number(form.get('percentOff')),
              startsAt: String(form.get('startsAt')),
              endsAt: String(form.get('endsAt')),
            };
            if (editing) {
              update.mutate(
                { id: editing.id, ...body },
                { onSuccess: () => setEditing(null) },
              );
              return;
            }
            create.mutate(body);
          }}
        >
          <label className="flex flex-col gap-gutter-xs">
            {t('common.vehicle')}
            <select
              name="vehicleId"
              defaultValue={editing?.vehicleId}
              className="rounded-md border border-outline bg-surface px-gutter-md py-gutter-sm"
              required
            >
              {(vehicles.data ?? []).map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.brand} {vehicle.model}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-gutter-xs">
            {t('deals.percent')}
            <input
              name="percentOff"
              type="number"
              min={1}
              max={90}
              defaultValue={editing?.percentOff ?? 10}
              className="rounded-md border border-outline bg-surface px-gutter-md py-gutter-sm"
              required
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            {t('deals.starts')}
            <input
              name="startsAt"
              type="date"
              defaultValue={editing?.startsAt ?? today}
              className="rounded-md border border-outline bg-surface px-gutter-md py-gutter-sm"
              required
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            {t('deals.ends')}
            <input
              name="endsAt"
              type="date"
              defaultValue={editing?.endsAt}
              className="rounded-md border border-outline bg-surface px-gutter-md py-gutter-sm"
              required
            />
          </label>
          <PremiumButton
            locked={!editing && locked}
            type="submit"
            onClick={() => undefined}
          >
            {editing ? t('deals.save') : t('deals.create')}
          </PremiumButton>
        </form>
        <QueryBody
          isLoading={deals.isLoading}
          isError={deals.isError}
          errorMessage={deals.error ? String(deals.error) : undefined}
          isEmpty={!deals.isLoading && (deals.data?.length ?? 0) === 0}
          loadingLabel={t('deals.loading')}
          emptyTitle={t('deals.empty')}
          emptyDescription=""
        >
          <Panel>
            <ul className="divide-y divide-surface-container-high">
              {(deals.data ?? []).map((deal) => (
                <li
                  key={deal.id}
                  className="flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md"
                >
                  <span>
                    {deal.percentOff}% · {deal.startsAt} – {deal.endsAt}
                  </span>
                  <div className="flex gap-gutter-sm">
                    <Button
                      variant="outline"
                      onClick={() => setEditing(deal)}
                    >
                      {t('deals.edit')}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => remove.mutate(deal.id)}
                    >
                      {t('deals.end')}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </QueryBody>
      </PageScroll>
      <UpsellDialog
        open={upsell}
        message={t(upsellKey(agency.data?.plan ?? 'FREE', 'deals'))}
        onOpenChange={setUpsell}
      />
    </PageFrame>
  );
}
