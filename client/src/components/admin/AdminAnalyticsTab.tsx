import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Banknote,
  Download,
  Printer,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AdminAnalyticsDto } from '@riglab/shared';
import { adminApi } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import { formatUah } from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Skeleton } from '../ui/Skeleton';

export function AdminAnalyticsTab() {
  const token = useAuthStore((s) => s.token);
  const pushToast = useToastStore((s) => s.push);

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [data, setData] = useState<AdminAnalyticsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingCsv, setDownloadingCsv] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(
    async (range?: { from?: string; to?: string }) => {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const res = await adminApi.getAnalytics(token, range);
        setData(res.data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Не вдалося завантажити аналітику');
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    void fetchAnalytics();
  }, [fetchAnalytics]);

  const handleApplyRange = () => {
    void fetchAnalytics({
      from: fromDate || undefined,
      to: toDate || undefined,
    });
  };

  const handleResetRange = () => {
    setFromDate('');
    setToDate('');
    void fetchAnalytics();
  };

  const handleDownloadCsv = async () => {
    if (!token) return;
    setDownloadingCsv(true);
    try {
      const blob = await adminApi.downloadSalesCsv(token, {
        from: fromDate || undefined,
        to: toDate || undefined,
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `riglab-sales-${fromDate || 'all'}-${toDate || 'now'}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
      pushToast('CSV-звіт реалізації завантажено', 'success');
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Помилка завантаження CSV', 'error');
    } finally {
      setDownloadingCsv(false);
    }
  };

  const printQuery = new URLSearchParams();
  if (fromDate) printQuery.set('from', fromDate);
  if (toDate) printQuery.set('to', toDate);
  const printHref = `/print/admin-report${printQuery.toString() ? `?${printQuery.toString()}` : ''}`;

  return (
    <div className="space-y-6">
      {/* Toolbar: date range + export/print */}
      <Card padding="sm" className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:items-end">
          <div className="w-full lg:w-44">
            <Input
              label="Період з"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div className="w-full lg:w-44">
            <Input
              label="Період по"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={handleApplyRange}
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              Застосувати
            </Button>
            {(fromDate || toDate) && (
              <Button variant="ghost" size="md" onClick={handleResetRange}>
                Скинути
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="md"
            loading={downloadingCsv}
            onClick={handleDownloadCsv}
            leftIcon={<Download className="h-4 w-4" />}
          >
            Експорт CSV (Excel)
          </Button>
          <Link to={printHref}>
            <Button variant="primary" size="md" leftIcon={<Printer className="h-4 w-4" />}>
              Друк звіту (A4)
            </Button>
          </Link>
        </div>
      </Card>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
          {error}
        </div>
      )}

      {loading || !data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} padding="md">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="mt-3 h-8 w-36" />
            </Card>
          ))}
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card padding="md" className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase dark:text-slate-400">
                  Загальна виручка
                </p>
                <p className="mt-2 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {formatUah(data.kpi.totalRevenue)}
                </p>
                <p className="mt-1 text-xs text-slate-400">без скасованих замовлень</p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                <Banknote className="h-5 w-5" />
              </div>
            </Card>

            <Card padding="md" className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase dark:text-slate-400">
                  Активні замовлення
                </p>
                <p className="mt-2 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {data.kpi.ordersCount}
                </p>
                <p className="mt-1 text-xs text-slate-400">за обраний період</p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400">
                <ShoppingBag className="h-5 w-5" />
              </div>
            </Card>

            <Card padding="md" className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase dark:text-slate-400">
                  Середній чек
                </p>
                <p className="mt-2 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {formatUah(data.kpi.averageOrderValue)}
                </p>
                <p className="mt-1 text-xs text-slate-400">на одне замовлення</p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-400">
                <TrendingUp className="h-5 w-5" />
              </div>
            </Card>

            <Card padding="md" className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase dark:text-slate-400">
                  Критичні залишки
                </p>
                <p className="mt-2 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {data.kpi.lowStockCount}
                </p>
                <p className="mt-1 text-xs text-slate-400">товарів із залишком ≤ 3 шт.</p>
              </div>
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  data.kpi.lowStockCount > 0
                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card padding="md">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Динаміка виручки по датах (₴)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Сума підтверджених та виконаних замовлень за днями
              </p>
              <div className="mt-4 h-72 w-full">
                {data.salesByDate.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-400">
                    Немає даних про продажі за обраний період
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.salesByDate} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="riglabRevenueFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        tickFormatter={(val: number) => `${Math.round(val / 1000)} тис.`}
                      />
                      <Tooltip
                        formatter={(value) => [formatUah(Number(value ?? 0)), 'Виручка']}
                        labelFormatter={(label) => `Дата: ${String(label)}`}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#4f46e5"
                        strokeWidth={2.5}
                        fill="url(#riglabRevenueFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>

            <Card padding="md">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Виручка за категоріями комплектуючих (₴)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Розподіл продажів між 8 основними категоріями
              </p>
              <div className="mt-4 h-72 w-full">
                {data.revenueByCategory.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-400">
                    Немає продажів по категоріях
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.revenueByCategory}
                      margin={{ top: 8, right: 12, left: 0, bottom: 24 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
                      <XAxis
                        dataKey="categoryNameUk"
                        tick={{ fontSize: 10 }}
                        angle={-20}
                        textAnchor="end"
                        interval={0}
                      />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        tickFormatter={(val: number) => `${Math.round(val / 1000)} тис.`}
                      />
                      <Tooltip
                        formatter={(value) => [formatUah(Number(value ?? 0)), 'Виручка']}
                      />
                      <Bar dataKey="revenue" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>
          </div>

          {/* Bottom tables: Top Products & Low Stock */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card padding="md">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Топ товарів за виручкою
              </h3>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-2 pr-3 font-semibold">Товар</th>
                      <th className="px-2 py-2 text-right font-semibold">Продано</th>
                      <th className="py-2 pl-2 text-right font-semibold">Виручка</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {data.topProducts.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-6 text-center text-slate-400">
                          Немає даних про реалізовані товари
                        </td>
                      </tr>
                    ) : (
                      data.topProducts.map((item) => (
                        <tr key={item.productId}>
                          <td className="py-2.5 pr-3">
                            <div className="font-medium text-slate-900 dark:text-slate-100">
                              {item.name}
                            </div>
                            <div className="font-mono text-[11px] text-slate-400">{item.sku}</div>
                          </td>
                          <td className="px-2 py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-300">
                            {item.unitsSold} шт.
                          </td>
                          <td className="py-2.5 pl-2 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                            {formatUah(item.revenue)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card padding="md">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Критичні залишки на складі (≤ 3 шт.)
                </h3>
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-2 pr-3 font-semibold">Товар</th>
                      <th className="px-2 py-2 font-semibold">Категорія</th>
                      <th className="py-2 pl-2 text-right font-semibold">Залишок</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {data.lowStockProducts.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-6 text-center text-emerald-600 dark:text-emerald-400">
                          Усі активні позиції мають достатній складський запас
                        </td>
                      </tr>
                    ) : (
                      data.lowStockProducts.map((item) => (
                        <tr key={item.id}>
                          <td className="py-2.5 pr-3">
                            <div className="font-medium text-slate-900 dark:text-slate-100">
                              {item.name}
                            </div>
                            <div className="font-mono text-[11px] text-slate-400">{item.sku}</div>
                          </td>
                          <td className="px-2 py-2.5 text-slate-600 dark:text-slate-400">
                            {item.categoryNameUk}
                          </td>
                          <td className="py-2.5 pl-2 text-right">
                            <StatusBadge kind="stock" stock={item.stock} showCount />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
