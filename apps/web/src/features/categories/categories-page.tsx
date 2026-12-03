import type { VehicleCategory, VehicleCategoryStatus } from '@rentflow/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Car, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/button.js';
import { QueryBody } from '@/components/feedback.js';
import { Field, Input, Textarea } from '@/components/field.js';
import { ResponsiveRecords } from '@/components/responsive-records.js';
import { ListSkeleton } from '@/components/skeleton.js';
import { PageHeader, Panel, StatusBadge } from '@/components/status.js';
import { Table, Td, Th, THead } from '@/components/table.js';
import { api, errorMessage } from '@/lib/api.js';
import { cn } from '@/lib/cn.js';
import { queryKeys } from '@/lib/query-keys.js';

type Draft = {
  id: string | null;
  name: string;
  description: string;
  status: VehicleCategoryStatus;
};

const emptyDraft: Draft = {
  id: null,
  name: '',
  description: '',
  status: 'ACTIVE',
};

export function CategoriesPage() {
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [formError, setFormError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const categories = useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => api.vehicleCategories(),
  });

  const save = useMutation({
    mutationFn: (values: Draft) => {
      const body = {
        name: values.name.trim(),
        description: values.description.trim(),
        status: values.status,
      };
      if (values.id) return api.updateVehicleCategory(values.id, body);
      return api.createVehicleCategory(body);
    },
    onSuccess: async () => {
      setDraft(emptyDraft);
      setFormError(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.categories });
    },
    onError: (error) => setFormError(errorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.deleteVehicleCategory(id),
    onSuccess: async (_result, id) => {
      if (draft.id === id) setDraft(emptyDraft);
      await queryClient.invalidateQueries({ queryKey: queryKeys.categories });
    },
  });

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (categories.data ?? []).filter((category) => {
      if (!needle) return true;
      return `${category.name} ${category.description}`
        .toLowerCase()
        .includes(needle);
    });
  }, [categories.data, search]);

  function edit(category: VehicleCategory) {
    setFormError(null);
    setDraft({
      id: category.id,
      name: category.name,
      description: category.description,
      status: category.status,
    });
  }

  return (
    <div className="flex flex-col gap-gutter-xl max-lg:pb-20">
      <PageHeader
        title="Vehicle Categories"
        description="Organize fleet classifications and category status"
        action={
          <div className="flex w-full flex-col gap-gutter-md sm:w-auto sm:flex-row sm:items-center">
            <label className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-on-surface-variant" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search vehicle categories"
                placeholder="Search categories..."
                className="w-full rounded-md border border-surface-container-high bg-surface-container py-gutter-sm pr-gutter-lg pl-10 font-body text-body-md outline-none placeholder:text-on-surface-variant focus:border-primary"
              />
            </label>
            <Button
              onClick={() => {
                setFormError(null);
                setDraft(emptyDraft);
              }}
            >
              <Plus className="size-4" />
              New Category
            </Button>
          </div>
        }
      />
      <div className="grid items-start gap-gutter-lg lg:grid-cols-[minmax(0,1fr)_320px]">
        <QueryBody
          isLoading={categories.isLoading}
          isError={categories.isError}
          errorMessage={
            categories.error ? errorMessage(categories.error) : undefined
          }
          isEmpty={!categories.isLoading && rows.length === 0}
          loadingLabel="Loading categories…"
          skeleton={<ListSkeleton label="Loading categories…" columns={5} />}
          emptyTitle={search ? 'No matching categories' : 'No categories'}
          emptyDescription={
            search
              ? 'No categories match that search.'
              : 'Create a category before adding vehicles.'
          }
          onRetry={() => void categories.refetch()}
        >
          <Panel>
            <ResponsiveRecords
              table={
                <Table>
                  <THead>
                    <Th>Icon</Th>
                    <Th>Category</Th>
                    <Th>Description</Th>
                    <Th>Assigned</Th>
                    <Th>Status</Th>
                    <Th className="text-right">Actions</Th>
                  </THead>
                  <tbody className="divide-y divide-surface-container-high">
                    {rows.map((category) => (
                      <CategoryRow
                        key={category.id}
                        category={category}
                        onEdit={() => edit(category)}
                        onDelete={() => remove.mutate(category.id)}
                      />
                    ))}
                  </tbody>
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
                        {category.description || 'No description'}
                      </p>
                    </div>
                    <StatusBadge status={category.status} />
                  </div>
                  <div className="flex items-center justify-between gap-gutter-md">
                    <p className="font-body text-label-sm text-on-surface">
                      {category.vehicleCount} vehicles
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
        <Panel className="p-gutter-lg">
          <header className="mb-gutter-lg flex items-center justify-between gap-gutter-sm border-b border-surface-container-high pb-gutter-md">
            <h2 className="font-display text-title-md">
              {draft.id ? 'Edit Category' : 'Add Category'}
            </h2>
            <span className="font-mono text-mono-md text-primary">
              {draft.id ? 'EDIT' : 'NEW'}
            </span>
          </header>
          <form
            className="flex flex-col gap-gutter-md"
            onSubmit={(event) => {
              event.preventDefault();
              if (!draft.name.trim()) {
                setFormError('Category name is required');
                return;
              }
              setFormError(null);
              save.mutate(draft);
            }}
          >
            <Field label="Category Name">
              <Input
                value={draft.name}
                placeholder="e.g. Sedan"
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
              />
            </Field>
            <Field label="Short Description">
              <Textarea
                rows={3}
                value={draft.description}
                placeholder="Brief classification summary..."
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
                Status
              </span>
              <div
                className="grid grid-cols-2 gap-gutter-xs rounded border border-surface-container-high bg-surface p-gutter-xs"
                role="group"
                aria-label="Category status"
              >
                <StatusChoice
                  pressed={draft.status === 'ACTIVE'}
                  onClick={() =>
                    setDraft((current) => ({ ...current, status: 'ACTIVE' }))
                  }
                >
                  Active
                </StatusChoice>
                <StatusChoice
                  pressed={draft.status === 'INACTIVE'}
                  onClick={() =>
                    setDraft((current) => ({ ...current, status: 'INACTIVE' }))
                  }
                >
                  Inactive
                </StatusChoice>
              </div>
            </div>
            {formError ? (
              <p role="alert" className="font-body text-body-sm text-error">
                {formError}
              </p>
            ) : null}
            {remove.error ? (
              <p role="alert" className="font-body text-body-sm text-error">
                {errorMessage(remove.error)}
              </p>
            ) : null}
            <footer className="flex items-center gap-gutter-sm border-t border-surface-container-high pt-gutter-md">
              <Button
                variant="secondary"
                onClick={() => {
                  setFormError(null);
                  setDraft(emptyDraft);
                }}
                disabled={save.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1"
                disabled={save.isPending}
              >
                {save.isPending ? 'Saving…' : 'Save Category'}
              </Button>
            </footer>
          </form>
        </Panel>
      </div>
    </div>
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
  return (
    <tr>
      <Td>
        <CategoryIcon inactive={category.status === 'INACTIVE'} />
      </Td>
      <Td className="font-headline text-title-md">{category.name}</Td>
      <Td className="max-w-xs whitespace-normal font-body text-body-sm text-on-surface-variant">
        {category.description || 'No description'}
      </Td>
      <Td>
        <span className="inline-flex rounded-full bg-surface-container-high px-gutter-sm py-gutter-xs font-body text-label-sm tabular-nums">
          {category.vehicleCount} vehicles
        </span>
      </Td>
      <Td>
        <StatusBadge status={category.status} />
      </Td>
      <Td className="text-right">
        <CategoryActions
          category={category}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </Td>
    </tr>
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
  return (
    <div className="inline-flex gap-gutter-xs">
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Edit ${category.name}`}
        onClick={onEdit}
      >
        <Pencil className="size-4" />
      </Button>
      {category.vehicleCount === 0 ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Delete ${category.name}`}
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

function StatusChoice({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        'rounded px-gutter-sm py-gutter-xs font-body text-label-md',
        pressed
          ? children === 'Active'
            ? 'bg-success-container text-on-success-container'
            : 'bg-surface-container-high text-on-surface'
          : 'text-on-surface-variant hover:text-on-surface',
      )}
    >
      {children}
    </button>
  );
}
