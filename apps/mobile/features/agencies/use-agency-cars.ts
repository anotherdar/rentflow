import { useMediaUrl, useVehicleCatalog } from '@rentflow/client';

export function useAgencyCars(agencySlug: string | undefined) {
  const mediaUrl = useMediaUrl();
  const catalog = useVehicleCatalog({
    agencySlug,
  });
  const vehicles = catalog.data?.pages.flatMap((page) => page.items) ?? [];

  return {
    vehicles,
    imageUrl: mediaUrl,
    pending: catalog.isPending,
    error: catalog.isError && vehicles.length === 0,
    loadingMore: catalog.isFetchingNextPage,
    loadMore: () => {
      if (!catalog.hasNextPage || catalog.isFetchingNextPage) return;
      void catalog.fetchNextPage();
    },
    refresh: () => {
      void catalog.refetch();
    },
  };
}
