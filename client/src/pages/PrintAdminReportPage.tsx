import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { AlertCircle, Download, RefreshCw, ShieldAlert } from 'lucide-react';
import { LOW_STOCK_THRESHOLD, type AdminAnalyticsDto } from '@riglab/shared';
import { EmptyState } from '../components/common/EmptyState';
import { PriceDisplay } from '../components/common/PriceDisplay';
import { StatusBadge } from '../components/common/StatusBadge';
import { PrintDocumentLayout } from '../components/print/PrintDocumentLayout';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { adminApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { formatDateUk, formatUah } from '../utils/formatters';

function formatIsoDateOnlyUk(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (match) {
    return `${match[3]}.${match[2]}.${match[1]}`;
  }
  return formatDateUk(isoDate);
}

export function PrintAdminReportPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const fromParam = searchParams.get('from') ?? undefined;
  const toParam = searchParams.get('to') ?? undefined;

  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const pushToast = useToastStore((s) => s.push);

  const [data, setData] = useState<AdminAnalyticsDto | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [downloadingCsv, setDownloadingCsv] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = useCallback(async () => {
    if (!token || user?.role !== 'ADMIN') {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getAnalytics(token, {
        from: fromParam,
        to: toParam,
      });
      setData(res.data);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Не вдалося завантажити дані аналітичного звіту.',
      );
    } finally {
      setLoading(false);
    }
  }, [token, user?.role, fromParam, toParam]);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  const handleDownloadCsv = async () => {
    if (!token) return;
    setDownloadingCsv(true);
    try {
      const blob = await adminApi.downloadSalesCsv(token, {
        from: fromParam,
        to: toParam,
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `riglab-sales-${data?.period.from ?? fromParam ?? 'report'}-${data?.period.to ?? toParam ?? 'now'}.csv`;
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

  // Guard: require auth
  if (!user || !token) {
    const redirectPath = `${location.pathname}${location.search}`;
    return <Navigate to={`/auth?redirect=${encodeURIComponent(redirectPath)}`} replace />;
  }

  // Guard: require ADMIN role
  if (user.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState
          icon={<ShieldAlert className="h-5 w-5" strokeWidth={1.5} />}
          title="Доступ заборонено (403)"
          description="Аналітичний звіт з реалізації та складських залишків доступний лише адміністраторам системи (роль ADMIN)."
          action={
            <Link to="/">
              <Button variant="primary">Повернутися на головну</Button>
            </Link>
          }
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-[210mm] space-y-4">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Card padding="lg" className="space-y-4">
          <Skeleton className="h-12 w-2/3" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-40 w-full" />
        </Card>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState
          icon={<AlertCircle className="h-5 w-5 text-[var(--danger)]" strokeWidth={1.5} />}
          title="Не вдалося сформувати звіт"
          description={error ?? 'Дані аналітики тимчасово недоступні.'}
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                variant="primary"
                onClick={() => void fetchReport()}
                leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
              >
                Спробувати ще раз
              </Button>
              <Link to="/admin">
                <Button variant="outline">До адмін-панелі</Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const totalCategoryRevenue = data.revenueByCategory.reduce((sum, item) => sum + item.revenue, 0);
  const totalCategoryUnits = data.revenueByCategory.reduce((sum, item) => sum + item.unitsSold, 0);
  const serviceFeeRevenue = Math.max(0, data.kpi.totalRevenue - totalCategoryRevenue);
  const periodLabel = `${formatIsoDateOnlyUk(data.period.from)} — ${formatIsoDateOnlyUk(data.period.to)}`;

  return (
    <PrintDocumentLayout
      pageTitle={`RigLab — Звіт з реалізації (${data.period.from} — ${data.period.to})`}
      documentTitle="Звіт з реалізації та складських залишків"
      documentSubtitle={`Звітний період: ${periodLabel}`}
      documentCode={`RPT-${data.period.from.replace(/-/g, '')}`}
      backTo="/admin"
      backLabel="До адмін-панелі"
      toolbarExtra={
        <Button
          variant="outline"
          size="md"
          loading={downloadingCsv}
          onClick={() => void handleDownloadCsv()}
          leftIcon={<Download className="h-4 w-4" strokeWidth={1.5} />}
        >
          Експорт CSV
        </Button>
      }
      footerNote={`Управлінський звіт ІС «RigLab» за період ${periodLabel}. Показники виручки розраховано без урахування скасованих замовлень.`}
    >
      {/* Section 1: KPI Summary */}
      <section className="print-avoid-break space-y-2">
        <h2 className="print-section-title text-sm font-semibold text-[#11161f]">
          1. Зведені ключові показники (KPI)
        </h2>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-[#cbd5e1] bg-[#f8fafc] p-3">
            <p className="text-[11px] leading-4 text-[#475569]">Загальна виручка</p>
            <div className="mt-1.5">
              <PriceDisplay amount={data.kpi.totalRevenue} size="lg" />
            </div>
            <p className="mt-1 text-[10px] text-[#475569]">Без скасованих замовлень</p>
          </div>

          <div className="rounded-lg border border-[#cbd5e1] bg-[#f8fafc] p-3">
            <p className="text-[11px] leading-4 text-[#475569]">Активні замовлення</p>
            <p className="mt-1.5 text-lg leading-tight font-semibold tabular-nums text-[#11161f]">
              {data.kpi.ordersCount}
            </p>
            <p className="mt-1 text-[10px] text-[#475569]">За звітний період</p>
          </div>

          <div className="rounded-lg border border-[#cbd5e1] bg-[#f8fafc] p-3">
            <p className="text-[11px] leading-4 text-[#475569]">Середній чек</p>
            <div className="mt-1.5">
              <PriceDisplay amount={data.kpi.averageOrderValue} size="lg" />
            </div>
            <p className="mt-1 text-[10px] text-[#475569]">На одне замовлення</p>
          </div>

          <div
            className={`rounded-lg border p-3 ${
              data.kpi.lowStockCount > 0
                ? 'border-[#fde68a] bg-[#fffbeb]'
                : 'border-[#cbd5e1] bg-[#f8fafc]'
            }`}
          >
            <p className="text-[11px] leading-4 text-[#475569]">Критичні залишки</p>
            <p
              className={`mt-1.5 text-lg leading-tight font-semibold tabular-nums ${
                data.kpi.lowStockCount > 0 ? 'text-[#b45309]' : 'text-[#15803d]'
              }`}
            >
              {data.kpi.lowStockCount} поз.
            </p>
            <p className="mt-1 text-[10px] text-[#475569]">
              Товарів із залишком ≤ {LOW_STOCK_THRESHOLD} шт.
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Sales by Category */}
      <section className="space-y-2">
        <h2 className="print-section-title text-sm font-semibold text-[#11161f]">
          2. Реалізація за категоріями комплектуючих
        </h2>

        <div className="print-scroll-wrap overflow-x-auto">
          <table className="print-table min-w-[540px]">
            <thead>
              <tr>
                <th className="w-8 text-center">№</th>
                <th>Категорія комплектуючих</th>
                <th className="w-24 text-right">Продано</th>
                <th className="w-32 text-right">Виручка</th>
                <th className="w-36 text-right">Частка виручки</th>
              </tr>
            </thead>
            <tbody>
              {data.revenueByCategory.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-5 text-center text-xs text-[#475569]">
                    За обраний період реалізацій по категоріях не зафіксовано.
                  </td>
                </tr>
              ) : (
                data.revenueByCategory.map((cat, idx) => {
                  const share =
                    totalCategoryRevenue > 0
                      ? Math.round((cat.revenue / totalCategoryRevenue) * 1000) / 10
                      : 0;
                  return (
                    <tr key={cat.categorySlug}>
                      <td className="text-center font-mono text-xs tabular-nums text-[#475569]">
                        {idx + 1}
                      </td>
                      <td className="text-xs font-medium text-[#11161f]">{cat.categoryNameUk}</td>
                      <td className="text-right font-mono text-xs tabular-nums whitespace-nowrap text-[#334155]">
                        {cat.unitsSold} шт.
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <PriceDisplay amount={cat.revenue} size="sm" className="font-semibold" />
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#e2e8f0]">
                            <div
                              className={`h-full rounded-full ${
                                idx === 0 ? 'bg-[#1d4ed8]' : 'bg-[#64748b]'
                              }`}
                              style={{ width: `${Math.min(100, share)}%` }}
                            />
                          </div>
                          <span className="w-11 font-mono text-xs tabular-nums text-[#334155]">
                            {share.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {data.revenueByCategory.length > 0 && (
              <tfoot>
                <tr>
                  <td colSpan={2} className="text-right text-xs text-[#334155]">
                    Разом по категоріях:
                  </td>
                  <td className="text-right font-mono text-xs tabular-nums whitespace-nowrap text-[#11161f]">
                    {totalCategoryUnits} шт.
                  </td>
                  <td className="text-right whitespace-nowrap">
                    <PriceDisplay amount={totalCategoryRevenue} size="sm" />
                  </td>
                  <td className="text-right font-mono text-xs tabular-nums text-[#11161f]">
                    100.0%
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {serviceFeeRevenue > 0 && (
          <p className="text-[11px] leading-4 text-[#475569]">
            Примітка: додатково враховано послуги професійної збірки та тестування ПК на суму{' '}
            <span className="font-mono font-semibold tabular-nums text-[#11161f]">
              +{formatUah(serviceFeeRevenue)}
            </span>{' '}
            (загальна виручка за період —{' '}
            <span className="font-mono font-semibold tabular-nums text-[#11161f]">
              {formatUah(data.kpi.totalRevenue)}
            </span>
            ).
          </p>
        )}
      </section>

      {/* Section 3: Daily Sales Dynamics & Section 4: Top Products */}
      <section className="space-y-4">
        <div className="space-y-2">
          <h2 className="print-section-title text-sm font-semibold text-[#11161f]">
            3. Динаміка продажів за датами
          </h2>

          <div className="print-scroll-wrap overflow-x-auto">
            <table className="print-table min-w-[460px]">
              <thead>
                <tr>
                  <th>Дата</th>
                  <th className="w-28 text-right">Замовлень</th>
                  <th className="w-36 text-right">Виручка за день</th>
                  <th className="w-36 text-right">Середній чек</th>
                </tr>
              </thead>
              <tbody>
                {data.salesByDate.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-5 text-center text-xs text-[#475569]">
                      За обраний період замовлень немає.
                    </td>
                  </tr>
                ) : (
                  data.salesByDate.map((row) => {
                    const dayAvg = row.orders > 0 ? Math.round(row.revenue / row.orders) : 0;
                    return (
                      <tr key={row.date}>
                        <td className="font-mono text-xs tabular-nums text-[#11161f]">
                          {formatIsoDateOnlyUk(row.date)}
                        </td>
                        <td className="text-right font-mono text-xs tabular-nums text-[#334155]">
                          {row.orders}
                        </td>
                        <td className="text-right whitespace-nowrap">
                          <PriceDisplay amount={row.revenue} size="sm" className="font-semibold" />
                        </td>
                        <td className="text-right font-mono text-xs tabular-nums whitespace-nowrap text-[#334155]">
                          {formatUah(dayAvg)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {data.salesByDate.length > 0 && (
                <tfoot>
                  <tr>
                    <td className="text-xs text-[#334155]">Усього за період:</td>
                    <td className="text-right font-mono text-xs tabular-nums text-[#11161f]">
                      {data.kpi.ordersCount}
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <PriceDisplay amount={data.kpi.totalRevenue} size="sm" />
                    </td>
                    <td className="text-right font-mono text-xs tabular-nums whitespace-nowrap text-[#11161f]">
                      {formatUah(data.kpi.averageOrderValue)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>

        {/* Section 4: Top Products */}
        <div className="space-y-2">
          <h2 className="print-section-title text-sm font-semibold text-[#11161f]">
            4. Топ-5 комплектуючих за обсягом реалізації
          </h2>

          <div className="print-scroll-wrap overflow-x-auto">
            <table className="print-table min-w-[520px]">
              <thead>
                <tr>
                  <th className="w-8 text-center">№</th>
                  <th className="w-32">Артикул (SKU)</th>
                  <th>Найменування товару</th>
                  <th className="w-24 text-right">Продано</th>
                  <th className="w-32 text-right">Виручка</th>
                </tr>
              </thead>
              <tbody>
                {data.topProducts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-5 text-center text-xs text-[#475569]">
                      Немає даних про реалізовані товари за обраний період.
                    </td>
                  </tr>
                ) : (
                  data.topProducts.map((item, idx) => (
                    <tr key={item.productId}>
                      <td className="text-center font-mono text-xs tabular-nums text-[#475569]">
                        {idx + 1}
                      </td>
                      <td className="font-mono text-[11px] whitespace-nowrap text-[#475569]">
                        {item.sku}
                      </td>
                      <td className="text-xs font-medium text-[#11161f]">{item.name}</td>
                      <td className="text-right font-mono text-xs tabular-nums whitespace-nowrap text-[#334155]">
                        {item.unitsSold} шт.
                      </td>
                      <td className="text-right whitespace-nowrap">
                        <PriceDisplay amount={item.revenue} size="sm" className="font-semibold" />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 5: Critical Low-Stock Inventory */}
      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="print-section-title text-sm font-semibold text-[#11161f]">
            5. Позиції з критичним складським залишком (≤ {LOW_STOCK_THRESHOLD} шт.)
          </h2>
          <span className="font-mono text-xs tabular-nums text-[#475569]">
            Усього позицій: {data.lowStockProducts.length}
          </span>
        </div>

        <div className="print-scroll-wrap overflow-x-auto">
          <table className="print-table min-w-[580px]">
            <thead>
              <tr>
                <th className="w-8 text-center">№</th>
                <th className="w-32">Артикул (SKU)</th>
                <th>Найменування товару</th>
                <th className="w-32">Категорія</th>
                <th className="w-28 text-right">Ціна</th>
                <th className="w-36 text-right">Стан залишку</th>
              </tr>
            </thead>
            <tbody>
              {data.lowStockProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-5 text-center text-xs font-medium text-[#15803d]">
                    Усі активні комплектуючі мають достатній складський запас (&gt;{' '}
                    {LOW_STOCK_THRESHOLD} шт.).
                  </td>
                </tr>
              ) : (
                data.lowStockProducts.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="text-center font-mono text-xs tabular-nums text-[#475569]">
                      {idx + 1}
                    </td>
                    <td className="font-mono text-[11px] whitespace-nowrap text-[#475569]">
                      {item.sku}
                    </td>
                    <td className="text-xs font-medium text-[#11161f]">{item.name}</td>
                    <td className="text-xs text-[#334155]">{item.categoryNameUk}</td>
                    <td className="text-right whitespace-nowrap">
                      <PriceDisplay amount={item.price} size="sm" />
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <StatusBadge kind="stock" stock={item.stock} showCount />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sign-off Block */}
      <section className="print-avoid-break border-t border-[#cbd5e1] pt-4">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="space-y-1 text-xs">
            <p className="font-semibold text-[#11161f]">Звіт сформував (Адміністратор ІС)</p>
            <div className="mt-7 border-b border-[#475569]" />
            <div className="flex items-center justify-between gap-2 text-[10px] text-[#475569]">
              <span>{user.name}</span>
              <span className="font-mono">{formatDateUk(new Date().toISOString())}</span>
            </div>
          </div>

          <div className="flex items-end justify-between gap-4">
            <div className="flex-1 space-y-1 text-xs">
              <p className="font-semibold text-[#11161f]">Затвердив (Керівник відділу реалізації)</p>
              <div className="mt-7 border-b border-[#475569]" />
              <p className="text-[10px] text-[#475569]">(підпис, ПІБ)</p>
            </div>
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-dashed border-[#64748b] font-mono text-[11px] font-medium text-[#64748b]"
              aria-label="Місце для печатки"
            >
              М.П.
            </div>
          </div>
        </div>
      </section>
    </PrintDocumentLayout>
  );
}
