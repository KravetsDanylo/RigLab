import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Cpu,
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

function NavCounter({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[11px] font-bold text-white tabular-nums dark:bg-indigo-500">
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

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
    }`;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <Cpu className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
              RigLab
            </span>
            <span className="hidden text-[11px] text-slate-500 sm:block dark:text-slate-400">
              Комплектуючі та конфігуратор ПК
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Основна навігація">
          <NavLink to="/" end className={navLinkClass}>
            Головна
          </NavLink>
          <NavLink to="/catalog" className={navLinkClass}>
            Каталог
          </NavLink>
          <NavLink to="/configurator" className={navLinkClass}>
            <Wrench className="h-4 w-4" />
            Конфігуратор ПК
            <NavCounter count={buildCount} />
          </NavLink>
          <NavLink to="/compare" className={navLinkClass}>
            <Scale className="h-4 w-4" />
            Порівняння
            <NavCounter count={compareCount} />
          </NavLink>
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={navLinkClass}>
              <ShieldCheck className="h-4 w-4" />
              Адмін
            </NavLink>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Увімкнути темну тему' : 'Увімкнути світлу тему'}
            title={theme === 'light' ? 'Темна тема' : 'Світла тема'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <Link
            to="/cart"
            className="relative inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <ShoppingCart className="h-4 w-4" />
            <span className="hidden sm:inline">Кошик</span>
            {cartCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[11px] font-bold text-white tabular-nums">
                {cartCount}
              </span>
            )}
          </Link>

          <Link
            to={user ? '/profile' : '/auth'}
            className="hidden h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-sm font-medium text-white hover:bg-indigo-700 sm:inline-flex dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            <User className="h-4 w-4" />
            <span className="max-w-28 truncate">{user ? user.name.split(' ')[0] : 'Увійти'}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Меню навігації"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden dark:border-slate-800 dark:bg-slate-900">
          <nav className="flex flex-col gap-1" aria-label="Мобільна навігація">
            <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Головна
            </NavLink>
            <NavLink to="/catalog" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Каталог комплектуючих
            </NavLink>
            <NavLink
              to="/configurator"
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              <Wrench className="h-4 w-4" />
              Конфігуратор ПК
              <NavCounter count={buildCount} />
            </NavLink>
            <NavLink to="/compare" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <Scale className="h-4 w-4" />
              Порівняння
              <NavCounter count={compareCount} />
            </NavLink>
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <ShieldCheck className="h-4 w-4" />
                Панель адміністратора
              </NavLink>
            )}
            <NavLink
              to={user ? '/profile' : '/auth'}
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              <User className="h-4 w-4" />
              {user ? `Кабінет (${user.name})` : 'Увійти / Реєстрація'}
            </NavLink>
          </nav>
        </div>
      )}
    </header>
  );
}
