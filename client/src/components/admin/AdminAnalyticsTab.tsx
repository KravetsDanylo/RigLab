import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Download, Printer, RefreshCw } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AdminAnalyticsDto } from '@riglab/shared';
import { adminApi } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { useToastStore } from '../../store/toastStore';
import { formatUah } from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Skeleton } from '../ui/Skeleton';

interface RevenueTooltipProps {
  active?: boolean;
  label?: string | number;
  payload?: ReadonlyArray<{ value?: number | string }>;
  prefix?: string;
}

function RevenueTooltip({ active, label, payload, prefix }: RevenueTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const amount = Number(payload[0]?.value ?? 0);
  const title = prefix ? `${prefix}: ${String(label ?? '')}` : String(label ?? '');

  return (
    <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 [box-shadow:var(--shadow-float)]">
      <p className="font-mono text-xs leading-4 text-[var(--text-muted)]">{title}</p>
      <p className="mt-1 font-mono text-sm leading-5 font-medium tabular-nums text-[var(--text-primary)]">
        {formatUah(amount)}
      </p>
    </div>
  );
}

export function AdminAnalyticsTab() {
  const token = useAuthStore((s) => s.token);
  const theme = useThemeStore((s) => s.theme);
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

  const rankedCategories = useMemo(
    () => (data ? [...data.revenueByCategory].sort((a, b) => b.revenue - a.revenue) : []),
    [data],
  );

  const isDark = theme === 'dark';
  const chartColors = {
    accent: isDark ? '#3b82f6' : '#1d4ed8',
    neutralBar: isDark ? '#2b3446' : '#cbd5e1',
    grid: isDark ? 'rgba(238, 241, 246, 0.08)' : 'rgba(17, 22, 31, 0.08)',
    tick: isDark ? '#7c8598' : '#667085',
    categoryLabel: isDark ? '#a0a8b8' : '#475467',
    dotRing: isDark ? '#131720' : '#ffffff',
    cursorFill: isDark ? 'rgba(238, 241, 246, 0.05)' : 'rgba(17, 22, 31, 0.04)',
  };

  const formatAxisK = (val: number) =>
    val >= 1000 ? `${Math.round(val / 1000)} тис.` : String(val);

  const printQuery = new URLSearchParams();
  if (fromDate) printQuery.set('from', fromDate);
  if (toDate) printQuery.set('to', toDate);
  const printHref = `/print/admin-report${printQuery.toString() ? `?${printQuery.toString()}` : ''}`;

  return (
    <div className="space-y-6">
      {/* Toolbar: date range + export/print */}
      <Card
        padding="sm"
        className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
      >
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
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-1">
            <Button
              variant="outline"
              size="md"
              onClick={handleApplyRange}
              leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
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
            leftIcon={<Download className="h-4 w-4" strokeWidth={1.5} />}
          >
            Експорт CSV (Excel)
          </Button>
          <Link to={printHref}>
            <Button
              variant="primary"
              size="md"
              leftIcon={<Printer className="h-4 w-4" strokeWidth={1.5} />}
            >
              Друк звіту (A4)
            </Button>
          </Link>
        </div>
      </Card>

      {error && (
        <Card className="border-[var(--danger-border)] bg-[var(--danger-soft)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-[var(--danger)]">
              <AlertCircle className="h-5 w-5 shrink-0" strokeWidth={1.5} />
              <p className="text-sm font-medium">{error}</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleApplyRange}
              leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
            >
              Спробувати ще раз
            </Button>
          </div>
        </Card>
      )}

      {loading || !data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} padding="md">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="mt-3 h-7 w-36" />
                <Skeleton className="mt-2 h-4 w-32" />
              </Card>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card padding="md" className="lg:col-span-7">
              <Skeleton className="h-5 w-52" />
              <Skeleton className="mt-4 h-72 w-full" />
            </Card>
            <Card padding="md" className="lg:col-span-5">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="mt-4 h-72 w-full" />
            </Card>
          </div>
        </div>
      ) : (
        <>
          {/* KPI Cards — quiet numeric strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card padding="md" className="flex flex-col justify-between">
              <p className="text-xs leading-4 text-[var(--text-secondary)]">Загальна виручка</p>
              <p className="mt-3 font-mono text-2xl leading-none font-medium tracking-[-0.02em] tabular-nums text-[var(--text-primary)]">
                {formatUah(data.kpi.totalRevenue)}
              </p>
              <p className="mt-2 text-xs leading-4 text-[var(--text-muted)]">
                Без скасованих замовлень
              </p>
            </Card>

            <Card padding="md" className="flex flex-col justify-between">
              <p className="text-xs leading-4 text-[var(--text-secondary)]">Активні замовлення</p>
              <p className="mt-3 font-mono text-2xl leading-none font-medium tracking-[-0.02em] tabular-nums text-[var(--text-primary)]">
                {data.kpi.ordersCount}
              </p>
              <p className="mt-2 text-xs leading-4 text-[var(--text-muted)]">За обраний період</p>
            </Card>

            <Card padding="md" className="flex flex-col justify-between">
              <p className="text-xs leading-4 text-[var(--text-secondary)]">Середній чек</p>
              <p className="mt-3 font-mono text-2xl leading-none font-medium tracking-[-0.02em] tabular-nums text-[var(--text-primary)]">
                {formatUah(data.kpi.averageOrderValue)}
              </p>
              <p className="mt-2 text-xs leading-4 text-[var(--text-muted)]">На одне замовлення</p>
            </Card>

            <Card padding="md" className="flex flex-col justify-between">
              <div className="flex items-center gap-2">
                {data.kpi.lowStockCount > 0 && (
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--warning)]"
                    aria-hidden="true"
                  />
                )}
                <p className="text-xs leading-4 text-[var(--text-secondary)]">Критичні залишки</p>
              </div>
              <p
                className={`mt-3 font-mono text-2xl leading-none font-medium tracking-[-0.02em] tabular-nums ${
                  data.kpi.lowStockCount > 0 ? 'text-[var(--warning)]' : 'text-[var(--text-primary)]'
                }`}
              >
                {data.kpi.lowStockCount}
              </p>
              <p className="mt-2 text-xs leading-4 text-[var(--text-muted)]">
                Товарів із залишком ≤ 3 шт.
              </p>
            </Card>
          </div>

          {/* Charts — primary trend (7 cols) + ranked categories (5 cols) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card padding="md" className="min-w-0 lg:col-span-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-base leading-6 font-medium text-[var(--text-primary)]">
                    Динаміка виручки по датах
                  </h2>
                  <p className="mt-1 text-xs leading-4 text-[var(--text-secondary)]">
                    Сума підтверджених і виконаних замовлень за днями
                  </p>
                </div>
                <span className="font-mono text-xs leading-4 text-[var(--text-muted)]">₴ / день</span>
              </div>

              <div className="mt-4 h-72 w-full sm:h-80">
                {data.salesByDate.length === 0 ? (
                  <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-[var(--border-hairline)] text-sm text-[var(--text-muted)]">
                    Немає даних про продажі за обраний період
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={data.salesByDate}
                      margin={{ top: 8, right: 24, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="riglabRevenueFill" x1="0" y1="0" x2="0" y2="1">
                          <stop
                            offset="0%"
                            stopColor={chartColors.accent}
                            stopOpacity={isDark ? 0.22 : 0.14}
                          />
                          <stop offset="100%" stopColor={chartColors.accent} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke={chartColors.grid} strokeDasharray="3 3" />
                      <XAxis
                        dataKey="date"
                        axisLine={false}
                        tickLine={false}
                        minTickGap={24}
                        tick={{
                          fontSize: 12,
                          fill: chartColors.tick,
                          fontFamily: 'var(--font-mono)',
                        }}
                      />
                      <YAxis
                        width={56}
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fontSize: 12,
                          fill: chartColors.tick,
                          fontFamily: 'var(--font-mono)',
                        }}
                        tickFormatter={formatAxisK}
                      />
                      <Tooltip
                        cursor={{ stroke: chartColors.grid, strokeWidth: 1 }}
                        content={<RevenueTooltip prefix="Дата" />}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke={chartColors.accent}
                        strokeWidth={2}
                        fill="url(#riglabRevenueFill)"
                        activeDot={{
                          r: 4,
                          fill: chartColors.accent,
                          stroke: chartColors.dotRing,
                          strokeWidth: 2,
                        }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>

            <Card padding="md" className="min-w-0 lg:col-span-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-base leading-6 font-medium text-[var(--text-primary)]">
                    Виручка за категоріями
                  </h2>
                  <p className="mt-1 text-xs leading-4 text-[var(--text-secondary)]">
                    Рейтинг 8 категорій, лідер виділений акцентом
                  </p>
                </div>
                <span className="font-mono text-xs leading-4 text-[var(--text-muted)]">₴</span>
              </div>

              <div className="mt-4 h-72 w-full sm:h-80">
                {rankedCategories.length === 0 ? (
                  <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-[var(--border-hairline)] text-sm text-[var(--text-muted)]">
                    Немає продажів по категоріях
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={rankedCategories}
                      layout="vertical"
                      margin={{ top: 4, right: 28, left: 0, bottom: 4 }}
                      barCategoryGap="26%"
                    >
                      <CartesianGrid
                        horizontal={false}
                        stroke={chartColors.grid}
                        strokeDasharray="3 3"
                      />
                      <XAxis
                        type="number"
                        axisLine={false}
                        tickLine={false}
                        tickCount={4}
                        tick={{
                          fontSize: 12,
                          fill: chartColors.tick,
                          fontFamily: 'var(--font-mono)',
                        }}
                        tickFormatter={formatAxisK}
                      />
                      <YAxis
                        type="category"
                        dataKey="categoryNameUk"
                        width={144}
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fontSize: 12,
                          fill: chartColors.categoryLabel,
                        }}
                      />
                      <Tooltip
                        cursor={{ fill: chartColors.cursorFill }}
                        content={<RevenueTooltip />}
                      />
                      <Bar dataKey="revenue" radius={[0, 4, 4, 0]} maxBarSize={18}>
                        {rankedCategories.map((entry, idx) => (
                          <Cell
                            key={entry.categorySlug}
                            fill={
                              idx === 0 && entry.revenue > 0
                                ? chartColors.accent
                                : chartColors.neutralBar
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>
          </div>

          {/* Bottom tables: Top Products (7 cols) & Low Stock (5 cols) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card padding="md" className="min-w-0 lg:col-span-7">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-base leading-6 font-medium text-[var(--text-primary)]">
                  Топ товарів за виручкою
                </h2>
                <span className="font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
                  {data.topProducts.length} поз.
                </span>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[440px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-secondary)]">
                      <th className="py-2 pr-3 font-medium">Товар</th>
                      <th className="px-3 py-2 text-right font-medium">Продано</th>
                      <th className="py-2 pl-3 text-right font-medium">Виручка</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {data.topProducts.length === 0 ? (
                      <tr>
                        <td
                          colSpan={3}
                          className="py-8 text-center text-sm text-[var(--text-muted)]"
                        >
                          Немає даних про реалізовані товари
                        </td>
                      </tr>
                    ) : (
                      data.topProducts.map((item) => (
                        <tr
                          key={item.productId}
                          className="transition-colors duration-150 hover:bg-[var(--bg-page)]"
                        >
                          <td className="py-3 pr-3">
                            <div className="text-sm font-medium text-[var(--text-primary)]">
                              {item.name}
                            </div>
                            <div className="mt-1 font-mono text-xs leading-4 text-[var(--text-muted)]">
                              {item.sku}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-xs tabular-nums whitespace-nowrap text-[var(--text-secondary)]">
                            {item.unitsSold} шт.
                          </td>
                          <td className="py-3 pl-3 text-right font-mono text-sm font-medium tabular-nums whitespace-nowrap text-[var(--text-primary)]">
                            {formatUah(item.revenue)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card padding="md" className="min-w-0 lg:col-span-5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-base leading-6 font-medium text-[var(--text-primary)]">
                  Критичні залишки на складі
                </h2>
                <span className="font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
                  ≤ 3 шт.
                </span>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[360px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-secondary)]">
                      <th className="py-2 pr-3 font-medium">Товар</th>
                      <th className="px-2 py-2 font-medium">Категорія</th>
                      <th className="py-2 pl-2 text-right font-medium">Залишок</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {data.lowStockProducts.length === 0 ? (
                      <tr>
                        <td
                          colSpan={3}
                          className="py-8 text-center text-sm text-[var(--positive)]"
                        >
                          Усі активні позиції мають достатній складський запас
                        </td>
                      </tr>
                    ) : (
                      data.lowStockProducts.map((item) => (
                        <tr
                          key={item.id}
                          className="transition-colors duration-150 hover:bg-[var(--bg-page)]"
                        >
                          <td className="py-3 pr-3">
                            <div className="text-sm font-medium text-[var(--text-primary)]">
                              {item.name}
                            </div>
                            <div className="mt-1 font-mono text-xs leading-4 text-[var(--text-muted)]">
                              {item.sku}
                            </div>
                          </td>
                          <td className="px-2 py-3 text-xs text-[var(--text-secondary)]">
                            {item.categoryNameUk}
                          </td>
                          <td className="py-3 pl-2 text-right whitespace-nowrap">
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
