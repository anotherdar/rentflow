import type { VehicleCategory, VehicleCategoryStatus } from '@rentflow/shared';
import {
  useCategories,
  useDeleteCategory,
  useSaveCategory,
} from '@rentflow/client';
import { useMemo, useRef, useState, type FormEvent } from 'react';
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
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const categories = useCategories();

  function closeForm() {
    setFormOpen(false);
    setFormError(null);
    setDraft(emptyDraft);
  }

  const save = useSaveCategory({
    onSuccess: () => closeForm(),
    onError: (error) => setFormError(errorMessage(error)),
  });
  const remove = useDeleteCategory({
    onSuccess: (_result, id) => {
      if (draftRef.current.id === id) closeForm();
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

  return {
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
  };
}
