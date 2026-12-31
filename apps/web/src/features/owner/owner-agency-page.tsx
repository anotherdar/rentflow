import {
  useCreateOwnerBoost,
  useCreateOwnerCampaign,
  useDeleteOwnerBoost,
  useDeleteOwnerCampaign,
  useOwnerAgency,
  useOwnerBoosts,
  useOwnerCampaigns,
  useOwnerPayments,
  useRecordOwnerPayment,
  useRestoreOwnerAgency,
  useSetOwnerPlan,
  useSuspendOwnerAgency,
} from '@rentflow/client';
import { utcToday } from '@rentflow/shared';
import { Link, useParams } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { ConfirmDialog } from '@/components/confirm-dialog.js';
import { QueryBody } from '@/components/feedback.js';
import { DetailSkeleton } from '@/components/skeleton.js';
import {
  PageFrame,
  PageHeader,
  PageScroll,
  Panel,
  StatusBadge,
} from '@/components/status.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.js';
import { notify } from '@/components/toaster.js';
import i18n from '@/i18n/index.js';
import { errorMessage } from '@/lib/error-message.js';
import { formatDate, formatMoney } from '@/lib/format.js';

export function OwnerAgencyPage() {
  const { t } = useTranslation();
  const params = useParams({ strict: false });
  const id = typeof params.id === 'string' ? params.id : undefined;
  const agency = useOwnerAgency(id);
  const [confirm, setConfirm] = useState<'suspend' | 'restore' | null>(null);
  const suspend = useSuspendOwnerAgency({
    onSuccess: () => {
      notify.success(i18n.t('toast.agencySuspended'));
      setConfirm(null);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.actionFailed'), {
        description: errorMessage(error),
      }),
  });
  const restore = useRestoreOwnerAgency({
    onSuccess: () => {
      notify.success(i18n.t('toast.agencyRestored'));
      setConfirm(null);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.actionFailed'), {
        description: errorMessage(error),
      }),
  });
  const data = agency.data;
  const pending = suspend.isPending || restore.isPending;
  const payments = useOwnerPayments(id);
  const boosts = useOwnerBoosts(id);
  const campaigns = useOwnerCampaigns(id);
  const record = useRecordOwnerPayment();
  const setPlan = useSetOwnerPlan();
  const createBoost = useCreateOwnerBoost();
  const deleteBoost = useDeleteOwnerBoost();
  const createCampaign = useCreateOwnerCampaign();
  const deleteCampaign = useDeleteOwnerCampaign();

  return (
    <PageFrame>
      <PageHeader
        title={data?.name ?? t('owner.agencyTitle')}
        description={t('owner.agencyDescription')}
        action={agencyAction(data, setConfirm, t)}
      />
      <PageScroll>
        <QueryBody
          isLoading={agency.isLoading}
          isError={agency.isError}
          errorMessage={agency.error ? errorMessage(agency.error) : undefined}
          isEmpty={false}
          loadingLabel={t('owner.agencyLoading')}
          skeleton={<DetailSkeleton label={t('owner.agencyLoading')} />}
          emptyTitle=""
          emptyDescription=""
          onRetry={() => void agency.refetch()}
        >
          {data ? (
            <div className="flex flex-col gap-gutter-xl">
              <section className="flex flex-col gap-gutter-md rounded-md border border-surface-container-high bg-surface-container p-gutter-lg">
                <div className="flex items-start justify-between gap-gutter-md">
                  <div className="min-w-0">
                    <h2 className="font-headline text-title-md">
                      {t('owner.profile')}
                    </h2>
                    <p className="font-body text-body-md text-on-surface-variant">
                      {data.slug}
                    </p>
                  </div>
                  <StatusBadge status={data.status} />
                </div>
                <dl className="grid gap-gutter-md sm:grid-cols-2">
                  <Detail label={t('owner.city')} value={data.city} />
                  <Detail label={t('common.phone')} value={data.phone} />
                  <Detail label={t('common.email')} value={data.email} />
                  <Detail label={t('owner.address')} value={data.address} />
                  <Detail label={t('owner.hours')} value={data.hours} />
                  <Detail
                    label={t('owner.joined')}
                    value={formatDate(data.createdAt)}
                  />
                </dl>
              </section>
              <section className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 xl:grid-cols-3">
                <Count label={t('owner.staff')} value={data.staffCount} />
                <Count label={t('owner.vehicles')} value={data.vehicleCount} />
                <Count label={t('owner.clients')} value={data.clientCount} />
                <Count
                  label={t('owner.signedContracts')}
                  value={data.signedContractCount}
                />
                <Count
                  label={t('dashboard.pending')}
                  value={data.reservationsByStatus.PENDING}
                />
                <Count
                  label={t('owner.activeRentals')}
                  value={data.reservationsByStatus.ACTIVE}
                />
              </section>
              <section className="flex flex-col gap-gutter-sm rounded-md border border-surface-container-high bg-surface-container p-gutter-lg">
                <h2 className="font-headline text-title-md">
                  {t('owner.revenue')}
                </h2>
                <p className="font-display text-headline-md text-primary tabular-nums">
                  {formatMoney(data.revenue.USD, 'USD')}
                </p>
                <p className="font-mono text-mono-md tabular-nums">
                  {formatMoney(data.revenue.DOP, 'DOP')}
                </p>
              </section>
              <section className="flex flex-col gap-gutter-md rounded-md border border-surface-container-high bg-surface-container p-gutter-lg">
                <h2 className="font-headline text-title-md">{t('owner.billing')}</h2>
                <p>
                  {t(`plan.name.${data.plan}`)} · {data.billingCycle ?? '—'} ·{' '}
                  {data.planEndsAt ?? '—'} · {data.billingStatus}
                </p>
                <form
                  className="grid gap-gutter-sm sm:grid-cols-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!id) return;
                    const form = new FormData(event.currentTarget);
                    record.mutate({
                      agencyId: id,
                      amountCents: Number(form.get('amountCents')),
                      kind: String(form.get('kind')) as
                        | 'PLAN'
                        | 'BOOST'
                        | 'CAMPAIGN'
                        | 'LATE_FEE',
                      paidAt: String(form.get('paidAt')),
                    });
                  }}
                >
                  <input
                    name="amountCents"
                    type="number"
                    min={1}
                    required
                    className="rounded-md border border-outline bg-surface px-gutter-md py-gutter-sm"
                  />
                  <select
                    name="kind"
                    className="rounded-md border border-outline bg-surface px-gutter-md py-gutter-sm"
                  >
                    <option value="PLAN">PLAN</option>
                    <option value="BOOST">BOOST</option>
                    <option value="CAMPAIGN">CAMPAIGN</option>
                    <option value="LATE_FEE">LATE_FEE</option>
                  </select>
                  <input
                    name="paidAt"
                    type="date"
                    defaultValue={utcToday()}
                    required
                    className="rounded-md border border-outline bg-surface px-gutter-md py-gutter-sm"
                  />
                  <Button type="submit">{t('owner.recordCash')}</Button>
                </form>
                <ul className="font-body text-body-sm">
                  {(payments.data ?? []).map((payment) => (
                    <li key={payment.id}>
                      {payment.kind} {payment.amountCents} {payment.paidAt}
                      {payment.usedAt ? ` · ${t('owner.used')}` : ''}
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-gutter-sm">
                  {(['FREE', 'FLEET', 'PLUS'] as const).map((plan) => (
                    <Button
                      key={plan}
                      variant="outline"
                      onClick={() => {
                        if (id) setPlan.mutate({ agencyId: id, plan });
                      }}
                    >
                      {plan}
                    </Button>
                  ))}
                </div>
                <form
                  className="flex flex-wrap gap-gutter-sm"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!id) return;
                    const cap = Number(
                      new FormData(event.currentTarget).get('vehicleCap'),
                    );
                    setPlan.mutate({
                      agencyId: id,
                      plan: 'PLUS',
                      vehicleCap: cap,
                    });
                  }}
                >
                  <input
                    name="vehicleCap"
                    type="number"
                    min={101}
                    placeholder={t('owner.vehicleCap')}
                    className="rounded-md border border-outline bg-surface px-gutter-md py-gutter-sm"
                  />
                  <Button type="submit">{t('owner.raiseCap')}</Button>
                </form>
                <form
                  className="grid gap-gutter-sm sm:grid-cols-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!id) return;
                    const form = new FormData(event.currentTarget);
                    createBoost.mutate({
                      agencyId: id,
                      vehicleId: String(form.get('vehicleId')),
                      startsAt: String(form.get('startsAt')),
                      endsAt: String(form.get('endsAt')),
                    });
                  }}
                >
                  <input
                    name="vehicleId"
                    placeholder={t('owner.vehicleId')}
                    required
                    className="rounded-md border border-outline bg-surface px-gutter-md py-gutter-sm"
                  />
                  <input
                    name="startsAt"
                    type="date"
                    required
                    className="rounded-md border border-outline bg-surface px-gutter-md py-gutter-sm"
                  />
                  <input
                    name="endsAt"
                    type="date"
                    required
                    className="rounded-md border border-outline bg-surface px-gutter-md py-gutter-sm"
                  />
                  <Button type="submit">{t('owner.addBoost')}</Button>
                </form>
                <ul>
                  {(boosts.data ?? []).map((boost) => (
                    <li key={boost.id} className="flex gap-gutter-sm">
                      {boost.vehicleId} {boost.startsAt}–{boost.endsAt}
                      <Button
                        variant="outline"
                        onClick={() => {
                          if (id) deleteBoost.mutate({ agencyId: id, id: boost.id });
                        }}
                      >
                        {t('common.close')}
                      </Button>
                    </li>
                  ))}
                </ul>
                <form
                  className="grid gap-gutter-sm sm:grid-cols-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!id) return;
                    const form = new FormData(event.currentTarget);
                    createCampaign.mutate({
                      agencyId: id,
                      startsAt: String(form.get('startsAt')),
                      endsAt: String(form.get('endsAt')),
                    });
                  }}
                >
                  <input
                    name="startsAt"
                    type="date"
                    required
                    className="rounded-md border border-outline bg-surface px-gutter-md py-gutter-sm"
                  />
                  <input
                    name="endsAt"
                    type="date"
                    required
                    className="rounded-md border border-outline bg-surface px-gutter-md py-gutter-sm"
                  />
                  <Button type="submit">{t('owner.addCampaign')}</Button>
                </form>
                <ul>
                  {(campaigns.data ?? []).map((campaign) => (
                    <li key={campaign.id} className="flex gap-gutter-sm">
                      {campaign.startsAt}–{campaign.endsAt}
                      <Button
                        variant="outline"
                        onClick={() => {
                          if (id)
                            deleteCampaign.mutate({
                              agencyId: id,
                              id: campaign.id,
                            });
                        }}
                      >
                        {t('common.close')}
                      </Button>
                    </li>
                  ))}
                </ul>
              </section>
              <Panel>
                <div className="border-b border-surface-container-high px-gutter-lg py-gutter-md">
                  <h2 className="font-headline text-title-md">
                    {t('owner.staff')}
                  </h2>
                </div>
                {data.staff.length === 0 ? (
                  <p className="px-gutter-lg py-section font-body text-body-md text-on-surface-variant">
                    {t('owner.staffEmpty')}
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('common.fullName')}</TableHead>
                        <TableHead>{t('common.email')}</TableHead>
                        <TableHead>{t('common.status')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="divide-y divide-surface-container-high">
                      {data.staff.map((member) => (
                        <TableRow key={member.id}>
                          <TableCell>
                            <Link
                              to="/owner/users/$id"
                              params={{ id: member.id }}
                              className="font-headline text-title-md text-primary"
                            >
                              {member.fullName}
                            </Link>
                          </TableCell>
                          <TableCell>{member.email}</TableCell>
                          <TableCell>
                            {member.suspendedAt ? (
                              <StatusBadge status="SUSPENDED" />
                            ) : (
                              <StatusBadge status="ACTIVE" />
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </Panel>
            </div>
          ) : null}
        </QueryBody>
      </PageScroll>
      <ConfirmDialog
        open={confirm === 'suspend'}
        title={t('owner.suspendAgencyTitle')}
        description={
          data ? t('owner.suspendAgencyDescription', { name: data.name }) : ''
        }
        confirmLabel={t('owner.suspend')}
        pending={pending}
        onConfirm={() => {
          if (id) suspend.mutate(id);
        }}
        onOpenChange={(open) => {
          if (!open) {
            setConfirm(null);
            suspend.reset();
          }
        }}
      />
      <ConfirmDialog
        open={confirm === 'restore'}
        title={t('owner.restoreAgencyTitle')}
        description={
          data ? t('owner.restoreAgencyDescription', { name: data.name }) : ''
        }
        confirmLabel={t('owner.restore')}
        confirmVariant="default"
        pending={pending}
        onConfirm={() => {
          if (id) restore.mutate(id);
        }}
        onOpenChange={(open) => {
          if (!open) {
            setConfirm(null);
            restore.reset();
          }
        }}
      />
    </PageFrame>
  );
}

function agencyAction(
  data: { status: string } | undefined,
  setConfirm: (value: 'suspend' | 'restore') => void,
  t: (key: string) => string,
) {
  if (!data) return undefined;
  if (data.status === 'SUSPENDED') {
    return (
      <Button onClick={() => setConfirm('restore')}>{t('owner.restore')}</Button>
    );
  }
  return (
    <Button variant="destructive" onClick={() => setConfirm('suspend')}>
      {t('owner.suspend')}
    </Button>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <dt className="font-body text-label-md text-on-surface-variant">
        {label}
      </dt>
      <dd className="font-body text-body-md">{value}</dd>
    </div>
  );
}

function Count({ label, value }: { label: string; value: number }) {
  return (
    <article className="flex min-w-0 flex-col gap-gutter-md rounded-md border border-surface-container-high bg-surface-container p-gutter-lg">
      <span className="font-body text-label-md text-on-surface-variant">
        {label}
      </span>
      <span className="font-display text-headline-lg tabular-nums">
        {value}
      </span>
    </article>
  );
}
