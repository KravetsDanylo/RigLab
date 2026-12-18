import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { BarChart3, Boxes, ClipboardList, ShieldAlert, ShieldCheck } from 'lucide-react';
import { AdminAnalyticsTab } from '../components/admin/AdminAnalyticsTab';
import { AdminOrdersTab } from '../components/admin/AdminOrdersTab';
import { AdminProductsTab } from '../components/admin/AdminProductsTab';
import { EmptyState } from '../components/common/EmptyState';
import { Badge } from '../components/ui/Badge';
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
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <EmptyState
          icon={<ShieldAlert className="h-7 w-7" />}
          title="Доступ заборонено (403)"
          description="Панель адміністратора доступна лише обліковим записам із роллю ADMIN."
          action={
            <Link to="/">
              <Button variant="primary">Повернутися на головну</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge tone="amber">
            <ShieldCheck className="h-3.5 w-3.5" />
            Панель адміністратора RigLab
          </Badge>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
            Управління магазином та аналітика
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Оперативний контроль продажів, складських залишків, каталогу комплектуючих та статусів
            замовлень.
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab('analytics')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
            tab === 'analytics'
              ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
              : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          Аналітика та звіти
        </button>

        <button
          type="button"
          onClick={() => setTab('products')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
            tab === 'products'
              ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
              : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Boxes className="h-4 w-4" />
          Товари та склад
        </button>

        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
            tab === 'orders'
              ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
              : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <ClipboardList className="h-4 w-4" />
          Замовлення
        </button>
      </div>

      {/* Tab Body */}
      <div className="mt-6">
        {tab === 'analytics' && <AdminAnalyticsTab />}
        {tab === 'products' && <AdminProductsTab />}
        {tab === 'orders' && <AdminOrdersTab />}
      </div>
    </div>
  );
}
