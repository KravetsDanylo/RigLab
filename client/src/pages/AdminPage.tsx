import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { BarChart3, Boxes, ClipboardList, ShieldAlert } from 'lucide-react';
import { AdminAnalyticsTab } from '../components/admin/AdminAnalyticsTab';
import { AdminOrdersTab } from '../components/admin/AdminOrdersTab';
import { AdminProductsTab } from '../components/admin/AdminProductsTab';
import { EmptyState } from '../components/common/EmptyState';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/authStore';

type AdminTab = 'analytics' | 'products' | 'orders';

export function AdminPage() {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const [tab, setTab] = useState<AdminTab>('analytics');

  if (!user || !token) {
    return <Navigate to="/auth?redirect=/admin" replace />;
  }

  if (user.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-3xl">
        <EmptyState
          icon={<ShieldAlert className="h-5 w-5" strokeWidth={1.5} />}
          title="Доступ заборонено (403)"
          description="Панель адміністратора доступна лише обліковим записам із роллю ADMIN"
          action={
            <Link to="/">
              <Button variant="primary">Повернутися на головну</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const tabClass = (active: boolean) =>
    `inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium whitespace-nowrap transition-colors duration-150 ease-[var(--ease-riglab)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)] sm:px-4 cursor-pointer ${
      active
        ? 'border-[var(--accent)] text-[var(--text-primary)]'
        : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
    }`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 text-xs leading-4 text-[var(--text-secondary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
            <span className="font-mono">Адмін-панель · RigLab</span>
          </div>
          <h1 className="mt-2 text-2xl leading-tight font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
            Управління магазином та аналітика
          </h1>
          <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
            Оперативний контроль продажів, складських залишків, каталогу комплектуючих і статусів
            замовлень
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Розділи панелі адміністратора"
        className="flex items-center gap-2 overflow-x-auto border-b border-[var(--border-hairline)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'analytics'}
          onClick={() => setTab('analytics')}
          className={tabClass(tab === 'analytics')}
        >
          <BarChart3 className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
          <span>Аналітика та звіти</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'products'}
          onClick={() => setTab('products')}
          className={tabClass(tab === 'products')}
        >
          <Boxes className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
          <span>Товари та склад</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'orders'}
          onClick={() => setTab('orders')}
          className={tabClass(tab === 'orders')}
        >
          <ClipboardList className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
          <span>Замовлення</span>
        </button>
      </div>

      {/* Tab Body */}
      <div>
        {tab === 'analytics' && <AdminAnalyticsTab />}
        {tab === 'products' && <AdminProductsTab />}
        {tab === 'orders' && <AdminOrdersTab />}
      </div>
    </div>
  );
}
