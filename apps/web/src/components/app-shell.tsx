import type { PublicUser } from '@rentflow/shared';
import { Link, useRouterState } from '@tanstack/react-router';
import {
  CalendarClock,
  Car,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  LogOut,
  Tags,
  Menu,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { clearSession } from '@/lib/session.js';
import { cn } from '@/lib/cn.js';

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/vehicles', label: 'Fleet', icon: Car },
  { to: '/categories', label: 'Categories', icon: Tags },
  { to: '/reservations', label: 'Reservations', icon: CalendarClock },
  { to: '/contracts', label: 'Contracts', icon: FileText },
  { to: '/clients', label: 'Clients', icon: Users },
  { to: '/users', label: 'Users', icon: Shield },
  { to: '/profile', label: 'Settings', icon: Settings },
] as const;

const barLinks = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/vehicles', label: 'Fleet', icon: Car },
  { to: '/contracts', label: 'Contracts', icon: FileText },
  { to: '/users', label: 'Users', icon: Shield },
  { to: '/profile', label: 'Settings', icon: Settings },
] as const;

const sidebarKey = 'rentflow.sidebar-collapsed';

export function AppShell({
  user,
  children,
}: {
  user: PublicUser;
  children: ReactNode;
}) {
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
        // Storage can be blocked. The toggle still applies for this visit.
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

  return (
    <div className="flex min-h-screen bg-surface text-on-surface">
      <aside
        className={cn(
          'hidden shrink-0 flex-col justify-between overflow-hidden border-r border-surface-container-high bg-surface-container lg:flex',
          collapsed ? 'w-20 px-gutter-sm py-gutter-lg' : 'w-64 p-gutter-lg',
        )}
      >
        <div className="flex flex-col gap-gutter-xl">
          <div
            className={cn(
              'flex items-center',
              collapsed
                ? 'flex-col gap-gutter-md'
                : 'justify-between gap-gutter-sm',
            )}
          >
            <Brand collapsed={collapsed} />
            <button
              type="button"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              onClick={toggleSidebar}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
            >
              {collapsed ? (
                <ChevronRight className="size-4" />
              ) : (
                <ChevronLeft className="size-4" />
              )}
            </button>
          </div>
          <Nav pathname={pathname} collapsed={collapsed} />
        </div>
        <UserFooter user={user} onLogout={logout} collapsed={collapsed} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-gutter-md border-b border-surface-container-high bg-surface-container px-gutter-lg py-gutter-md lg:hidden">
          <Brand />
          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex size-10 items-center justify-center rounded border border-surface-container-high text-on-surface"
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </header>
        <main className="flex flex-1 flex-col gap-gutter-xl p-gutter-lg pb-24 lg:p-section">
          {children}
        </main>
        <nav
          aria-label="Primary"
          className="fixed inset-x-0 bottom-0 z-20 border-t border-surface-container-high bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <div className="grid h-16 grid-cols-5">
            {barLinks.map((link) => {
              const Icon = link.icon;
              const active = pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex flex-col items-center justify-center gap-gutter-xs font-body text-label-sm',
                    active ? 'text-primary' : 'text-on-surface-variant',
                  )}
                >
                  <Icon
                    className="size-6"
                    strokeWidth={active ? 2.25 : 1.75}
                    aria-hidden="true"
                  />
                  {link.label}
                </Link>
              );
            })}
          </div>
        </nav>
        {menuOpen ? (
          <MobileMenu
            pathname={pathname}
            user={user}
            onClose={() => setMenuOpen(false)}
            onLogout={logout}
          />
        ) : null}
      </div>
    </div>
  );
}

function MobileMenu({
  pathname,
  user,
  onClose,
  onLogout,
}: {
  pathname: string;
  user: PublicUser;
  onClose: () => void;
  onLogout: () => void;
}) {
  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label="Close menu"
        className="fixed inset-0 z-30 bg-surface/80"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className="fixed top-0 right-0 bottom-0 z-40 flex w-[min(100%,280px)] flex-col justify-between border-l border-surface-container-high bg-surface-container p-gutter-lg"
      >
        <div className="flex flex-col gap-gutter-xl">
          <div className="flex items-center justify-between">
            <Brand />
            <button
              type="button"
              aria-label="Close menu"
              onClick={onClose}
              className="inline-flex size-10 items-center justify-center rounded border border-surface-container-high"
            >
              <X className="size-5" />
            </button>
          </div>
          <Nav pathname={pathname} />
        </div>
        <UserFooter user={user} onLogout={onLogout} />
      </div>
    </div>
  );
}

function Brand({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div
      className={cn(
        'flex items-center gap-gutter-md',
        collapsed && 'justify-center',
      )}
    >
      <img
        src="/logo.png"
        alt=""
        className="size-9 shrink-0 rounded object-cover"
      />
      {collapsed ? null : (
        <div className="flex flex-col">
          <span className="font-display text-title-md">RentFlow</span>
          <span className="font-body text-label-sm text-on-surface-variant">
            Back Office
          </span>
        </div>
      )}
    </div>
  );
}

function Nav({
  pathname,
  collapsed = false,
}: {
  pathname: string;
  collapsed?: boolean;
}) {
  return (
    <nav
      aria-label="Sidebar navigation"
      className="flex flex-col gap-gutter-xs"
    >
      {links.map((link) => {
        const Icon = link.icon;
        const active = pathname === link.to;
        return (
          <Link
            key={link.to}
            to={link.to}
            aria-current={active ? 'page' : undefined}
            title={collapsed ? link.label : undefined}
            className={cn(
              'flex items-center gap-gutter-md rounded py-gutter-md',
              collapsed ? 'justify-center px-gutter-sm' : 'px-gutter-md',
              active
                ? 'bg-primary font-headline text-label-lg text-on-primary'
                : 'font-body text-label-md text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
            )}
          >
            <Icon className="size-5 shrink-0" aria-hidden="true" />
            {collapsed ? (
              <span className="sr-only">{link.label}</span>
            ) : (
              link.label
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0] ?? '')
      .join('')
      .toUpperCase() || '?'
  );
}

function UserFooter({
  user,
  onLogout,
  collapsed = false,
}: {
  user: PublicUser;
  onLogout: () => void;
  collapsed?: boolean;
}) {
  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-gutter-md border-t border-surface-container-high pt-gutter-md">
        <span
          title={user.fullName}
          className="inline-flex size-9 items-center justify-center rounded-full bg-surface-container-high font-headline text-label-sm"
        >
          {initials(user.fullName)}
        </span>
        <button type="button" aria-label="Sign out" onClick={onLogout}>
          <LogOut className="size-5 text-on-surface-variant" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-gutter-sm border-t border-surface-container-high pt-gutter-md">
      <div className="min-w-0">
        <p className="truncate font-headline text-label-md">{user.fullName}</p>
        <p className="font-body text-body-sm text-on-surface-variant">
          Administrator
        </p>
      </div>
      <button type="button" aria-label="Sign out" onClick={onLogout}>
        <LogOut className="size-5 text-on-surface-variant" />
      </button>
    </div>
  );
}
