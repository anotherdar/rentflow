import type { VehicleCategory, VehicleCategoryStatus } from '@rentflow/shared';
import {
  useCategories,
  useDeleteCategory,
  useSaveCategory,
} from '@rentflow/client';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import { notify } from '@/components/toaster.js';
import i18n from '@/i18n/index.js';
import { errorMessage } from '@/lib/error-message.js';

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

export function useCategoriesPage() {
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<VehicleCategory | null>(
    null,
  );
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const categories = useCategories();

  function closeForm() {
    setFormOpen(false);
    setFormError(null);
    setDraft(emptyDraft);
  }

  const save = useSaveCategory({
    onSuccess: (_result, variables) => {
      notify.success(
        i18n.t(
          variables.id ? 'toast.categoryUpdated' : 'toast.categoryCreated',
        ),
      );
      closeForm();
    },
    onError: (error) =>
      notify.error(i18n.t('toast.saveFailed'), {
        description: errorMessage(error),
      }),
  });
  const remove = useDeleteCategory({
    onSuccess: (_result, id) => {
      notify.success(i18n.t('toast.categoryDeleted'));
      setPendingDelete(null);
      if (draftRef.current.id === id) closeForm();
    },
    onError: (error) =>
      notify.error(i18n.t('toast.deleteFailed'), {
        description: errorMessage(error),
      }),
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

  function openCreate() {
    setFormError(null);
    setDraft(emptyDraft);
    setFormOpen(true);
  }

  function edit(category: VehicleCategory) {
    setFormError(null);
    setDraft({
      id: category.id,
      name: category.name,
      description: category.description,
      status: category.status,
    });
    setFormOpen(true);
  }

  function pickStatus(next: readonly string[]) {
    const picked = next.find((item) => item !== draft.status);
    if (picked === 'ACTIVE' || picked === 'INACTIVE') {
      setDraft((current) => ({ ...current, status: picked }));
    }
  }

  function submit(event: FormEvent<HTMLFormElement>, nameRequired: string) {
    event.preventDefault();
    if (!draft.name.trim()) {
      setFormError(nameRequired);
      return;
    }
    setFormError(null);
    save.mutate({
      id: draft.id,
      name: draft.name.trim(),
      description: draft.description.trim(),
      status: draft.status,
    });
  }

  function requestDelete(category: VehicleCategory) {
    setPendingDelete(category);
  }

  function onDeleteOpenChange(open: boolean) {
    if (!open) setPendingDelete(null);
  }

  function confirmDelete() {
    if (!pendingDelete) return;
    remove.mutate(pendingDelete.id);
  }

  return {
    search,
    setSearch,
    draft,
    setDraft,
    formOpen,
    formError,
    pendingDelete,
    categories,
    save,
    remove,
    rows,
    closeForm,
    openCreate,
    edit,
    submit,
    pickStatus,
    requestDelete,
    onDeleteOpenChange,
    confirmDelete,
  };
}
