import { useQueryClient } from '@tanstack/react-query';
import { useRouterState } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { clearSession } from '@/lib/session.js';

const sidebarKey = 'rentflow.sidebar-collapsed';

export function useAppShell() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const queryClient = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(sidebarKey) === '1';
    } catch {
      return false;
    }
  });

  function toggleSidebar() {
    setCollapsed((value) => {
      const next = !value;
      try {
        localStorage.setItem(sidebarKey, next ? '1' : '0');
      } catch {
        return next;
      }
      return next;
    });
  }

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  function logout() {
    clearSession();
    queryClient.clear();
    window.location.assign('/login');
  }

  return {
    pathname,
    menuOpen,
    setMenuOpen,
    collapsed,
    toggleSidebar,
    logout,
  };
}
