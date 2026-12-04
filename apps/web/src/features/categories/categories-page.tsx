import type { VehicleCategory } from '@rentflow/shared';
import { Car, Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { Dialog } from '@/components/dialog.js';
import { QueryBody } from '@/components/feedback.js';
import { Field, Input, Textarea } from '@/components/field.js';
import { ResponsiveRecords } from '@/components/responsive-records.js';
import { ListSkeleton } from '@/components/skeleton.js';
import { SearchField } from '@/components/search-field.js';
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
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group.js';
import { errorMessage } from '@/lib/error-message.js';
import { cn } from '@/lib/cn.js';
import { useCategoriesPage } from './use-categories-page.js';

export function CategoriesPage() {
  const { t } = useTranslation();
  const {
    search,
    setSearch,
    draft,
    setDraft,
    formOpen,
    formError,
    categories,
    save,
    remove,
    rows,
    closeForm,
    openCreate,
    edit,
    submit,
    pickStatus,
  } = useCategoriesPage();

  return (
    <PageFrame>
      <PageHeader
        title={t('categories.title')}
        description={t('categories.description')}
        action={
          <Button onClick={openCreate}>
            <Plus className="size-4" />
            {t('categories.create')}
          </Button>
        }
      />
      <SearchField
        value={search}
        onChange={setSearch}
        label={t('categories.searchLabel')}
        placeholder={t('categories.searchPlaceholder')}
      />
      <PageScroll className="max-lg:pb-20">
      {remove.error ? (
        <p role="alert" className="font-body text-body-sm text-error">
          {errorMessage(remove.error)}
        </p>
      ) : null}
      <QueryBody
        isLoading={categories.isLoading}
        isError={categories.isError}
        errorMessage={
          categories.error ? errorMessage(categories.error) : undefined
        }
        isEmpty={!categories.isLoading && rows.length === 0}
        loadingLabel={t('categories.loading')}
        skeleton={<ListSkeleton label={t('categories.loading')} columns={5} />}
        emptyTitle={
          search ? t('categories.emptyMatchTitle') : t('categories.emptyTitle')
        }
        emptyDescription={
          search ? t('categories.emptySearch') : t('categories.emptyDefault')
        }
        onRetry={() => void categories.refetch()}
      >
        <Panel>
          <ResponsiveRecords
            table={
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('categories.icon')}</TableHead>
                    <TableHead>{t('categories.name')}</TableHead>
                    <TableHead>{t('categories.descriptionColumn')}</TableHead>
                    <TableHead>{t('categories.assigned')}</TableHead>
                    <TableHead>{t('common.status')}</TableHead>
                    <TableHead className="text-right">
                      {t('common.actions')}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-surface-container-high">
                  {rows.map((category) => (
                    <CategoryRow
                      key={category.id}
                      category={category}
                      onEdit={() => edit(category)}
                      onDelete={() => remove.mutate(category.id)}
                    />
                  ))}
                </TableBody>
              </Table>
            }
            cards={rows.map((category) => (
              <li
                key={category.id}
                className="flex flex-col gap-gutter-md px-gutter-lg py-gutter-lg"
              >
                <div className="flex items-start gap-gutter-md">
                  <CategoryIcon inactive={category.status === 'INACTIVE'} />
                  <div className="min-w-0 flex-1">
                    <p className="font-headline text-title-md">
                      {category.name}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {category.description || t('categories.noDescription')}
                    </p>
                  </div>
                  <StatusBadge status={category.status} />
                </div>
                <div className="flex items-center justify-between gap-gutter-md">
                  <p className="font-body text-label-sm text-on-surface">
                    {t('categories.vehicles', {
                      count: category.vehicleCount,
                    })}
                  </p>
                  <CategoryActions
                    category={category}
                    onEdit={() => edit(category)}
                    onDelete={() => remove.mutate(category.id)}
                  />
                </div>
              </li>
            ))}
          />
        </Panel>
      </QueryBody>
      </PageScroll>
      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!open) closeForm();
        }}
        layout="drawer"
        title={draft.id ? t('categories.editTitle') : t('categories.addTitle')}
      >
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) =>
            submit(event, t('validation.categoryNameRequired'))
          }
        >
          <div className="flex min-h-0 flex-1 flex-col gap-gutter-md overflow-y-auto">
            <Field label={t('categories.nameLabel')}>
              <Input
                value={draft.name}
                placeholder={t('categories.namePlaceholder')}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
              />
            </Field>
            <Field label={t('categories.shortDescription')}>
              <Textarea
                rows={3}
                value={draft.description}
                placeholder={t('categories.descriptionPlaceholder')}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
              />
            </Field>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-md text-on-surface-variant">
                {t('common.status')}
              </span>
              <ToggleGroup
                aria-label={t('categories.statusGroup')}
                value={[draft.status]}
                onValueChange={pickStatus}
                className="grid w-full grid-cols-2 gap-gutter-xs rounded border border-surface-container-high bg-surface p-gutter-xs"
              >
                <ToggleGroupItem
                  value="ACTIVE"
                  className="h-auto rounded px-gutter-sm py-gutter-xs font-body text-label-md text-on-surface-variant hover:text-on-surface aria-pressed:bg-success-container aria-pressed:text-on-success-container"
                >
                  {t('status.ACTIVE')}
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="INACTIVE"
                  className="h-auto rounded px-gutter-sm py-gutter-xs font-body text-label-md text-on-surface-variant hover:text-on-surface aria-pressed:bg-surface-container-high aria-pressed:text-on-surface"
                >
                  {t('status.INACTIVE')}
                </ToggleGroupItem>
              </ToggleGroup>
            </div>
            {formError ? (
              <p role="alert" className="font-body text-body-sm text-error">
                {formError}
              </p>
            ) : null}
          </div>
          <footer className="flex shrink-0 flex-col-reverse gap-gutter-sm border-t border-surface-container-high pt-gutter-md lg:flex-row lg:justify-end">
            <Button
              variant="secondary"
              className="w-full lg:w-auto"
              onClick={closeForm}
              disabled={save.isPending}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              className="w-full lg:w-auto"
              loading={save.isPending}
            >
              {t('categories.save')}
            </Button>
          </footer>
        </form>
      </Dialog>
    </PageFrame>
  );
}

function CategoryRow({
  category,
  onEdit,
  onDelete,
}: {
  category: VehicleCategory;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  return (
    <TableRow>
      <TableCell>
        <CategoryIcon inactive={category.status === 'INACTIVE'} />
      </TableCell>
      <TableCell className="font-headline text-title-md">
        {category.name}
      </TableCell>
      <TableCell className="max-w-xs whitespace-normal font-body text-body-sm text-on-surface-variant">
        {category.description || t('categories.noDescription')}
      </TableCell>
      <TableCell>
        <span className="inline-flex rounded-full bg-surface-container-high px-gutter-sm py-gutter-xs font-body text-label-sm tabular-nums">
          {t('categories.vehicles', { count: category.vehicleCount })}
        </span>
      </TableCell>
      <TableCell>
        <StatusBadge status={category.status} />
      </TableCell>
      <TableCell className="text-right">
        <CategoryActions
          category={category}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </TableCell>
    </TableRow>
  );
}

function CategoryActions({
  category,
  onEdit,
  onDelete,
}: {
  category: VehicleCategory;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="inline-flex gap-gutter-xs">
      <Button
        variant="ghost"
        size="icon"
        aria-label={t('common.editNamed', { name: category.name })}
        onClick={onEdit}
      >
        <Pencil className="size-4" />
      </Button>
      {category.vehicleCount === 0 ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('common.deleteNamed', { name: category.name })}
          onClick={onDelete}
        >
          <Trash2 className="size-4" />
        </Button>
      ) : null}
    </div>
  );
}

function CategoryIcon({ inactive }: { inactive: boolean }) {
  return (
    <div className="flex h-8 w-10 items-center justify-center rounded border border-surface-container-high bg-surface">
      <Car
        className={cn(
          'size-4',
          inactive ? 'text-on-surface-variant' : 'text-primary',
        )}
        aria-hidden="true"
      />
    </div>
  );
}
