import {
  useActiveCategories,
  useMediaUrl,
  useVehicleCatalog,
} from '@rentflow/client';
import { useEffect, useState } from 'react';

function useDebounced(value: string, delay: number) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [delay, value]);

  return debounced;
}

export function useCatalog() {
  const mediaUrl = useMediaUrl();
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const debouncedQuery = useDebounced(query.trim(), 300);
  const categories = useActiveCategories();
  const catalog = useVehicleCatalog({
    q: debouncedQuery,
    categoryId: categoryId ?? undefined,
  });
  const vehicles = catalog.data?.pages.flatMap((page) => page.items) ?? [];

  return {
    query,
    setQuery,
    categoryId,
    setCategoryId,
    categories: categories.data ?? [],
    categoriesError: categories.isError,
    vehicles,
    imageUrl: mediaUrl,
    pending: catalog.isPending,
    error: catalog.isError && vehicles.length === 0,
    refreshing: catalog.isRefetching && !catalog.isFetchingNextPage,
    loadingMore: catalog.isFetchingNextPage,
    filterKey: `${debouncedQuery}|${categoryId ?? 'ALL'}`,
    refresh: () => {
      void catalog.refetch();
      void categories.refetch();
    },
    loadMore: () => {
      if (!catalog.hasNextPage || catalog.isFetchingNextPage) return;
      void catalog.fetchNextPage();
    },
  };
}
