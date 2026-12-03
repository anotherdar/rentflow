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
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
    return null;
  }
}

function compactNow(): boolean {
  const match = media();
  if (!match) return false;
  return match.matches;
}

export function useCompact() {
  const [compact, setCompact] = useState(compactNow);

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
