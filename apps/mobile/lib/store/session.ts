import type { UserRole } from '@rentflow/shared';
import { create } from 'zustand';

export type AppLocale = 'es' | 'en';

type SessionState = {
  ready: boolean;
  token: string | null;
  userId: string | null;
  role: UserRole | null;
  locale: AppLocale;
  notificationsEnabled: boolean;
  hydrate: (token: string | null) => void;
  setSession: (session: {
    token: string;
    userId: string;
    role: UserRole;
  }) => void;
  setLocale: (locale: AppLocale) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  clearSession: () => void;
};

export const useSessionStore = create<SessionState>((set) => ({
  ready: false,
  token: null,
  userId: null,
  role: null,
  locale: 'es',
  notificationsEnabled: true,
  hydrate: (token) => set({ ready: true, token }),
  setSession: (session) =>
    set({
      token: session.token,
      userId: session.userId,
      role: session.role,
    }),
  setLocale: (locale) => set({ locale }),
  setNotificationsEnabled: (notificationsEnabled) =>
    set({ notificationsEnabled }),
  clearSession: () => set({ token: null, userId: null, role: null }),
}));

export function useSessionReady() {
  return useSessionStore((state) => state.ready);
}

export function useHasToken() {
  return useSessionStore((state) => state.token !== null);
}

export function useLocale() {
  return useSessionStore((state) => state.locale);
}

export function useNotificationsEnabled() {
  return useSessionStore((state) => state.notificationsEnabled);
}
