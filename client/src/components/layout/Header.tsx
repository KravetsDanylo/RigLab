import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Home,
  LayoutGrid,
  Menu,
  Moon,
  Scale,
  ShieldCheck,
  ShoppingCart,
  Sun,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useCartStore } from '../../store/cartStore';
import { useCompareStore } from '../../store/compareStore';
import { useConfiguratorStore } from '../../store/configuratorStore';
import { useThemeStore } from '../../store/themeStore';

function RigLabMark() {
  return (
    <span
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--text-primary)] text-[var(--bg-surface)]"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
        <rect
          x="5"
          y="5"
          width="14"
          height="14"
          rx="2"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <rect x="9.5" y="9.5" width="5" height="5" rx="0.75" fill="currentColor" />
        <path
          d="M9 2.5V5M15 2.5V5M9 19V21.5M15 19V21.5M2.5 9H5M2.5 15H5M19 9H21.5M19 15H21.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

function NavCounter({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1 font-mono text-xs leading-4 font-medium tabular-nums text-[var(--text-secondary)]">
      {count}
    </span>
  );
}

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggleTheme } = useThemeStore();
  const user = useAuthStore((s) => s.user);
  const cartCount = useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));
  const compareCount = useCompareStore((s) => s.items.length);
  const buildCount = useConfiguratorStore((s) => Object.values(s.slots).filter(Boolean).length);

  const desktopNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors duration-150 ease-[var(--ease-riglab)] ${
      isActive
        ? 'border border-[var(--border-hairline)] bg-[var(--bg-raised)] text-[var(--text-primary)]'
        : 'border border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]'
    }`;

  const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex h-10 items-center justify-between rounded-lg px-3 text-sm font-medium transition-colors duration-150 ${
      isActive
        ? 'bg-[var(--bg-raised)] text-[var(--text-primary)]'
        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]'
    }`;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-lg"
        >
          <RigLabMark />
          <span className="text-base leading-none font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            RigLab
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Основна навігація">
          <NavLink to="/" end className={desktopNavLinkClass}>
            Головна
          </NavLink>
          <NavLink to="/catalog" className={desktopNavLinkClass}>
            Каталог
          </NavLink>
          <NavLink to="/configurator" className={desktopNavLinkClass}>
            Конфігуратор ПК
            <NavCounter count={buildCount} />
          </NavLink>
          <NavLink to="/compare" className={desktopNavLinkClass}>
            Порівняння
            <NavCounter count={compareCount} />
          </NavLink>
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={desktopNavLinkClass}>
              Адмін
            </NavLink>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Увімкнути темну тему' : 'Увімкнути світлу тему'}
            title={theme === 'light' ? 'Темна тема' : 'Світла тема'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-transparent text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] cursor-pointer"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Sun className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>

          <Link
            to="/cart"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            <ShoppingCart className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
            <span className="hidden sm:inline">Кошик</span>
            {cartCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-[var(--accent-soft)] px-1 font-mono text-xs leading-4 font-medium tabular-nums text-[var(--accent-text)]">
                {cartCount}
              </span>
            )}
          </Link>

          <Link
            to={user ? '/profile' : '/auth'}
            className="hidden h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] sm:inline-flex"
          >
            <User className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} />
            <span className="max-w-28 truncate">{user ? user.name.split(' ')[0] : 'Увійти'}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Меню навігації"
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)] lg:hidden cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Мобільна навігація">
            <NavLink to="/" end className={mobileNavLinkClass} onClick={() => setMobileOpen(false)}>
              <span className="flex items-center gap-3">
                <Home className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                <span>Головна</span>
              </span>
            </NavLink>
            <NavLink to="/catalog" className={mobileNavLinkClass} onClick={() => setMobileOpen(false)}>
              <span className="flex items-center gap-3">
                <LayoutGrid className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                <span>Каталог комплектуючих</span>
              </span>
            </NavLink>
            <NavLink
              to="/configurator"
              className={mobileNavLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              <span className="flex items-center gap-3">
                <Wrench className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                <span>Конфігуратор ПК</span>
              </span>
              <NavCounter count={buildCount} />
            </NavLink>
            <NavLink to="/compare" className={mobileNavLinkClass} onClick={() => setMobileOpen(false)}>
              <span className="flex items-center gap-3">
                <Scale className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                <span>Порівняння</span>
              </span>
              <NavCounter count={compareCount} />
            </NavLink>
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" className={mobileNavLinkClass} onClick={() => setMobileOpen(false)}>
                <span className="flex items-center gap-3">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                  <span>Панель адміністратора</span>
                </span>
              </NavLink>
            )}
            <div className="my-1 border-t border-[var(--border-hairline)]" />
            <NavLink
              to={user ? '/profile' : '/auth'}
              className={mobileNavLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              <span className="flex items-center gap-3">
                <User className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                <span>{user ? `Кабінет (${user.name})` : 'Увійти / Реєстрація'}</span>
              </span>
            </NavLink>
          </nav>
        </div>
      )}
    </header>
  );
}
