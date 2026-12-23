import { logout as logoutRequest, useRentflowClient } from '@rentflow/client';
import { useQueryClient } from '@tanstack/react-query';
import { useRouterState } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { clearSession } from '@/lib/session.js';

const sidebarKey = 'rentflow.sidebar-collapsed';

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(sidebarKey) === '1';
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
    return false;
  }
}

function storeCollapsed(collapsed: boolean): void {
  try {
    localStorage.setItem(sidebarKey, collapsed ? '1' : '0');
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
  }
}

export function useAppShell() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const queryClient = useQueryClient();
  const client = useRentflowClient();
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);

  function toggleSidebar() {
    setCollapsed((value) => {
      const next = !value;
      storeCollapsed(next);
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
    void logoutRequest(client).finally(() => {
      clearSession();
      queryClient.clear();
      window.location.assign('/login');
    });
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
