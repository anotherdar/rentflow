import { useLayoutEffect, useState } from 'react';

const query = '(max-width: 1023px)';

function media() {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return null;
  }
  try {
    return window.matchMedia(query);
  } catch {
    return null;
  }
}

export function useCompact() {
  const [compact, setCompact] = useState(() => media()?.matches ?? false);

  useLayoutEffect(() => {
    const match = media();
    if (!match) return;
    const update = () => setCompact(match.matches);
    update();
    match.addEventListener('change', update);
    return () => match.removeEventListener('change', update);
  }, []);

  return compact;
}
