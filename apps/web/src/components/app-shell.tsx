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
import { useTranslation } from 'react-i18next';
import { LanguageMenu } from '@/components/language-switch.js';
import { clearSession } from '@/lib/session.js';
import { cn } from '@/lib/cn.js';

const links = [
  { to: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { to: '/vehicles', labelKey: 'nav.fleet', icon: Car },
  { to: '/categories', labelKey: 'nav.categories', icon: Tags },
  { to: '/reservations', labelKey: 'nav.reservations', icon: CalendarClock },
  { to: '/contracts', labelKey: 'nav.contracts', icon: FileText },
  { to: '/clients', labelKey: 'nav.clients', icon: Users },
  { to: '/users', labelKey: 'nav.users', icon: Shield },
  { to: '/profile', labelKey: 'nav.settings', icon: Settings },
] as const;

const barLinks = [
  { to: '/dashboard', labelKey: 'nav.home', icon: LayoutDashboard },
  { to: '/vehicles', labelKey: 'nav.fleet', icon: Car },
  { to: '/contracts', labelKey: 'nav.contracts', icon: FileText },
  { to: '/users', labelKey: 'nav.users', icon: Shield },
  { to: '/profile', labelKey: 'nav.settings', icon: Settings },
] as const;

const sidebarKey = 'rentflow.sidebar-collapsed';

export function AppShell({
  user,
  children,
}: {
  user: PublicUser;
  children: ReactNode;
}) {
  const { t } = useTranslation();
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
              aria-label={
                collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')
              }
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
          <div className="flex items-center gap-gutter-sm">
            <LanguageMenu />
            <button
              type="button"
              aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex size-10 items-center justify-center rounded border border-surface-container-high text-on-surface"
            >
              {menuOpen ? (
                <X className="size-5" />
              ) : (
                <Menu className="size-5" />
              )}
            </button>
          </div>
        </header>
        <main className="flex flex-1 flex-col gap-gutter-xl p-gutter-lg pb-24 lg:p-section">
          {children}
        </main>
        <nav
          aria-label={t('nav.primary')}
          className="fixed inset-x-0 bottom-0 z-20 border-t border-surface-container-high bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <div className="grid h-16 grid-cols-5">
            {barLinks.map((link) => {
              const Icon = link.icon;
              const active = pathname === link.to;
              const label = t(link.labelKey);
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
                  {label}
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
  const { t } = useTranslation();
  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label={t('nav.closeMenu')}
        className="fixed inset-0 z-30 bg-surface/80"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('nav.menu')}
        className="fixed top-0 right-0 bottom-0 z-40 flex w-[min(100%,280px)] flex-col justify-between border-l border-surface-container-high bg-surface-container p-gutter-lg"
      >
        <div className="flex flex-col gap-gutter-xl">
          <div className="flex items-center justify-between">
            <Brand />
            <button
              type="button"
              aria-label={t('nav.closeMenu')}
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
  const { t } = useTranslation();
  return (
    <Link
      to="/dashboard"
      aria-label={collapsed ? 'Home' : undefined}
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
            {t('nav.backOffice')}
          </span>
        </div>
      )}
    </Link>
  );
}

function Nav({
  pathname,
  collapsed = false,
}: {
  pathname: string;
  collapsed?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t('nav.sidebar')}
      className="flex flex-col gap-gutter-xs"
    >
      {links.map((link) => {
        const Icon = link.icon;
        const active = pathname === link.to;
        const label = t(link.labelKey);
        return (
          <Link
            key={link.to}
            to={link.to}
            aria-current={active ? 'page' : undefined}
            title={collapsed ? label : undefined}
            className={cn(
              'flex items-center gap-gutter-md rounded py-gutter-md',
              collapsed ? 'justify-center px-gutter-sm' : 'px-gutter-md',
              active
                ? 'bg-primary font-headline text-label-lg text-on-primary'
                : 'font-body text-label-md text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
            )}
          >
            <Icon className="size-5 shrink-0" aria-hidden="true" />
            {collapsed ? <span className="sr-only">{label}</span> : label}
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
  const { t } = useTranslation();
  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-gutter-md border-t border-surface-container-high pt-gutter-md">
        <span
          title={user.fullName}
          className="inline-flex size-9 items-center justify-center rounded-full bg-surface-container-high font-headline text-label-sm"
        >
          {initials(user.fullName)}
        </span>
        <LanguageMenu />
        <button type="button" aria-label={t('nav.signOut')} onClick={onLogout}>
          <LogOut className="size-5 text-on-surface-variant" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-md border-t border-surface-container-high pt-gutter-md">
      <LanguageMenu />
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="min-w-0">
          <p className="truncate font-headline text-label-md">
            {user.fullName}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant">
            {t('nav.administrator')}
          </p>
        </div>
        <button type="button" aria-label={t('nav.signOut')} onClick={onLogout}>
          <LogOut className="size-5 text-on-surface-variant" />
        </button>
      </div>
    </div>
  );
}
