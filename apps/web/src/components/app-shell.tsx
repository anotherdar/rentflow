import { isOwnerPanel, type PublicUser } from '@rentflow/shared';
import { Link } from '@tanstack/react-router';
import {
  Building2,
  CalendarClock,
  Car,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  LogOut,
  Tags,
  Menu,
  Megaphone,
  Percent,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { cn } from '@/lib/cn.js';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet.js';
import { useAppShell } from './use-app-shell.js';

const officeLinks = [
  { to: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { to: '/vehicles', labelKey: 'nav.fleet', icon: Car },
  { to: '/categories', labelKey: 'nav.categories', icon: Tags },
  { to: '/reservations', labelKey: 'nav.reservations', icon: CalendarClock },
  { to: '/contracts', labelKey: 'nav.contracts', icon: FileText },
  { to: '/clients', labelKey: 'nav.clients', icon: Users },
  { to: '/users', labelKey: 'nav.users', icon: Shield },
  { to: '/deals', labelKey: 'nav.deals', icon: Percent },
  { to: '/campaigns', labelKey: 'nav.campaigns', icon: Megaphone },
  { to: '/profile', labelKey: 'nav.settings', icon: Settings },
] as const;

const officeBarLinks = [
  { to: '/dashboard', labelKey: 'nav.home', icon: LayoutDashboard },
  { to: '/vehicles', labelKey: 'nav.fleet', icon: Car },
  { to: '/contracts', labelKey: 'nav.contracts', icon: FileText },
  { to: '/users', labelKey: 'nav.users', icon: Shield },
  { to: '/profile', labelKey: 'nav.settings', icon: Settings },
] as const;

const ownerLinks = [
  { to: '/owner', labelKey: 'nav.ownerDashboard', icon: LayoutDashboard },
  { to: '/owner/agencies', labelKey: 'nav.ownerAgencies', icon: Building2 },
  { to: '/owner/users', labelKey: 'nav.ownerUsers', icon: Users },
  { to: '/profile', labelKey: 'nav.settings', icon: Settings },
] as const;

const ownerBarLinks = ownerLinks;

function linkActive(pathname: string, to: string): boolean {
  if (to === '/owner' || to === '/dashboard' || to === '/profile') {
    return pathname === to;
  }
  return pathname === to || pathname.startsWith(`${to}/`);
}

export function AppShell({
  user,
  children,
}: {
  user: PublicUser;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { pathname, menuOpen, setMenuOpen, collapsed, toggleSidebar, logout } =
    useAppShell();
  const owner = isOwnerPanel(user.role, user.agencyId);
  const links = owner ? ownerLinks : officeLinks;
  const barLinks = owner ? ownerBarLinks : officeBarLinks;
  const home = owner ? '/owner' : '/dashboard';
  const subtitleKey = owner ? 'nav.ownerPanel' : 'nav.backOffice';

  return (
    <div className="flex h-dvh overflow-hidden bg-surface text-on-surface">
      <aside
        className={cn(
          'hidden h-full shrink-0 flex-col justify-between overflow-hidden border-r border-surface-container-high bg-surface-container transition-[width,padding] duration-200 ease-in-out lg:flex',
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
            <Brand collapsed={collapsed} home={home} subtitleKey={subtitleKey} />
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
          <Nav pathname={pathname} collapsed={collapsed} links={links} />
        </div>
        <UserFooter user={user} onLogout={logout} collapsed={collapsed} />
      </aside>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-20 flex shrink-0 items-center justify-between gap-gutter-md border-b border-surface-container-high bg-surface-container px-gutter-lg py-gutter-md lg:hidden">
          <Brand home={home} subtitleKey={subtitleKey} />
          <div className="flex items-center gap-gutter-sm">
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
        <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col px-gutter-lg pt-gutter-lg lg:px-section lg:pt-section">
            {children}
          </div>
        </main>
        <nav
          aria-label={t('nav.primary')}
          className="fixed inset-x-0 bottom-0 z-20 border-t border-surface-container-high bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <div
            className={
              owner ? 'grid h-16 grid-cols-4' : 'grid h-16 grid-cols-5'
            }
          >
            {barLinks.map((link) => {
              const Icon = link.icon;
              const active = linkActive(pathname, link.to);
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
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetContent
            side="right"
            showCloseButton={false}
            className="data-[side=right]:inset-y-gutter-sm data-[side=right]:right-0 data-[side=right]:h-auto data-[side=right]:w-[min(100%,260px)] justify-between gap-0 rounded-l-md border-surface-container-high p-gutter-lg sm:max-w-65"
          >
            <SheetTitle className="sr-only">{t('nav.menu')}</SheetTitle>
            <SheetDescription className="sr-only">
              {t('nav.sidebar')}
            </SheetDescription>
            <div className="flex flex-col gap-gutter-xl">
              <div className="flex items-center justify-between">
                <Brand home={home} subtitleKey={subtitleKey} />
                <Button
                  type="button"
                  variant="secondary"
                  size="icon-lg"
                  aria-label={t('nav.closeMenu')}
                  onClick={() => setMenuOpen(false)}
                >
                  <X className="size-5" />
                </Button>
              </div>
              <Nav pathname={pathname} links={links} />
            </div>
            <UserFooter user={user} onLogout={logout} />
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}

function Brand({
  collapsed = false,
  home,
  subtitleKey,
}: {
  collapsed?: boolean;
  home: '/owner' | '/dashboard';
  subtitleKey: 'nav.ownerPanel' | 'nav.backOffice';
}) {
  const { t } = useTranslation();
  return (
    <Link
      to={home}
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
            {t(subtitleKey)}
          </span>
        </div>
      )}
    </Link>
  );
}

function Nav({
  pathname,
  collapsed = false,
  links,
}: {
  pathname: string;
  collapsed?: boolean;
  links: typeof officeLinks | typeof ownerLinks;
}) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t('nav.sidebar')} className="flex flex-col gap-gutter-xs">
      {links.map((link) => {
        const Icon = link.icon;
        const active = linkActive(pathname, link.to);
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
        <button type="button" aria-label={t('nav.signOut')} onClick={onLogout}>
          <LogOut className="size-5 text-on-surface-variant" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-md border-t border-surface-container-high pt-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="min-w-0">
          <p className="truncate font-headline text-label-md">
            {user.fullName}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant">
            {t(`status.${user.role}`)}
          </p>
        </div>
        <button type="button" aria-label={t('nav.signOut')} onClick={onLogout}>
          <LogOut className="size-5 text-on-surface-variant" />
        </button>
      </div>
    </div>
  );
}
