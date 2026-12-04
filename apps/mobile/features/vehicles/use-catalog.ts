import { useMediaUrl } from '@rentflow/client';
import { useMemo, useState } from 'react';
import {
  catalogVehicles,
  type CatalogCategory,
} from '@/features/vehicles/placeholders';

export function useCatalog() {
  const mediaUrl = useMediaUrl();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CatalogCategory>('all');
  const image = mediaUrl(null);

  const vehicles = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return catalogVehicles.filter((vehicle) => {
      if (category !== 'all' && vehicle.category !== category) return false;
      if (!needle) return true;
      return `${vehicle.name} ${vehicle.category}`
        .toLowerCase()
        .includes(needle);
    });
  }, [category, query]);

  return {
    query,
    setQuery,
    category,
    setCategory,
    vehicles,
    image,
  };
}
