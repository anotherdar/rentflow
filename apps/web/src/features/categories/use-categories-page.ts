import type { VehicleCategory, VehicleCategoryStatus } from '@rentflow/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import { api, errorMessage } from '@/lib/api.js';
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

export function useCategoriesPage() {
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const queryClient = useQueryClient();
  const categories = useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => api.vehicleCategories(),
  });

  function closeForm() {
    setFormOpen(false);
    setFormError(null);
    setDraft(emptyDraft);
  }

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
      closeForm();
      await queryClient.invalidateQueries({ queryKey: queryKeys.categories });
    },
    onError: (error) => setFormError(errorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.deleteVehicleCategory(id),
    onSuccess: async (_result, id) => {
      if (draftRef.current.id === id) closeForm();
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
    save.mutate(draft);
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
