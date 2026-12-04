import { useState } from 'react';

export function useAuthMode() {
  const [registering, setRegistering] = useState(false);
  return {
    registering,
    toggle: () => setRegistering((current) => !current),
  };
}
