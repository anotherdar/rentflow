import type { PublicUser } from '@rentflow/shared';
import { Link, useRouterState } from '@tanstack/react-router';
import {
  CalendarClock,
  Car,
  FileText,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { clearSession } from '@/lib/session.js';
import { cn } from '@/lib/cn.js';

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/vehicles', label: 'Fleet', icon: Car },
  { to: '/reservations', label: 'Reservations', icon: CalendarClock },
  { to: '/contracts', label: 'Contracts', icon: FileText },
  { to: '/clients', label: 'Clients', icon: Users },
  { to: '/profile', label: 'Settings', icon: Settings },
] as const;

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

  function logout() {
    clearSession();
    queryClient.clear();
    window.location.assign('/login');
  }

  return (
    <div className="flex min-h-screen bg-surface text-on-surface">
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-surface-container-high bg-surface-container p-gutter-lg md:flex">
        <div className="flex flex-col gap-gutter-xl">
          <Brand />
          <Nav pathname={pathname} />
        </div>
        <UserFooter user={user} onLogout={logout} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-gutter-md border-b border-surface-container-high bg-surface-container px-gutter-lg py-gutter-md md:hidden">
          <Brand />
          <button
            type="button"
            aria-label="Sign out"
            onClick={logout}
            className="text-on-surface-variant"
          >
            <LogOut className="size-5" />
          </button>
        </header>
        <div className="flex gap-gutter-sm overflow-x-auto border-b border-surface-container-high px-gutter-lg py-gutter-sm md:hidden">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={cn(
                'shrink-0 rounded px-gutter-md py-gutter-sm font-body text-label-md',
                pathname === link.to
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-variant',
              )}
            >
              {link.label}
            </Link>
          ))}
        </div>
        <main className="flex flex-1 flex-col gap-gutter-xl p-gutter-lg md:p-section">
          {children}
        </main>
      </div>
    </div>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-gutter-md">
      <img
        src="/logo.png"
        alt=""
        className="size-9 shrink-0 rounded object-cover"
      />
      <div className="flex flex-col">
        <span className="font-display text-title-md">RentFlow</span>
        <span className="font-body text-label-sm text-on-surface-variant">
          Back Office
        </span>
      </div>
    </div>
  );
}

function Nav({ pathname }: { pathname: string }) {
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
            className={cn(
              'flex items-center gap-gutter-md rounded px-gutter-md py-gutter-md',
              active
                ? 'bg-primary font-headline text-label-lg text-on-primary'
                : 'font-body text-label-md text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
            )}
          >
            <Icon className="size-5" aria-hidden="true" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

function UserFooter({
  user,
  onLogout,
}: {
  user: PublicUser;
  onLogout: () => void;
}) {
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
