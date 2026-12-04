import { useState } from 'react';

export function useContractTabs() {
  const [tab, setTab] = useState<'active' | 'history'>('active');
  return { tab, setTab };
}
