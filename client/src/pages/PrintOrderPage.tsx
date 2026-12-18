import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, Lock, RefreshCw } from 'lucide-react';
import {
  DELIVERY_METHOD_LABELS_UK,
  PAYMENT_METHOD_LABELS_UK,
  type OrderDto,
} from '@riglab/shared';
import { EmptyState } from '../components/common/EmptyState';
import { PriceDisplay } from '../components/common/PriceDisplay';
import { StatusBadge } from '../components/common/StatusBadge';
import { PrintDocumentLayout } from '../components/print/PrintDocumentLayout';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { ordersApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { formatDateTimeUk, formatUah } from '../utils/formatters';

export function PrintOrderPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const guestToken = searchParams.get('token');

  const authToken = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);

  const [order, setOrder] = useState<OrderDto | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const hasAccessCredentials = Boolean(authToken || guestToken);

  const fetchOrder = useCallback(async () => {
    if (!id) {
      setError('Не вказано ідентифікатор замовлення.');
      setLoading(false);
      return;
    }

    if (!authToken && !guestToken) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await ordersApi.getById(id, {
        token: authToken,
        guestToken,
      });
      setOrder(res.data);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Не вдалося завантажити дані замовлення для друку.',
      );
    } finally {
      setLoading(false);
    }
  }, [id, authToken, guestToken]);

  useEffect(() => {
    void fetchOrder();
  }, [fetchOrder]);

  const backTo = user?.role === 'ADMIN' ? '/admin' : user ? '/profile' : '/catalog';
  const backLabel =
    user?.role === 'ADMIN'
      ? 'До адмін-панелі'
      : user
        ? 'До моїх замовлень'
        : 'До каталогу';

  // Guard: neither user JWT nor guest invoice token
  if (!hasAccessCredentials) {
    const redirectTarget = id ? `/print/order/${id}` : '/profile';
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState
          icon={<Lock className="h-5 w-5" strokeWidth={1.5} />}
          title="Потрібен доступ до накладної"
          description="Для перегляду та друку товарного чека увійдіть у свій акаунт або відкрийте персональне посилання з токеном, отримане після оформлення гостьового замовлення."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link to={`/auth?redirect=${encodeURIComponent(redirectTarget)}`}>
                <Button variant="primary">Увійти в акаунт</Button>
              </Link>
              <Link to="/catalog">
                <Button variant="outline">До каталогу</Button>
              </Link>
            </div>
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
          <Skeleton className="h-44 w-full" />
        </Card>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState
          icon={<AlertCircle className="h-5 w-5 text-[var(--danger)]" strokeWidth={1.5} />}
          title="Не вдалося завантажити накладну"
          description={error ?? 'Замовлення не знайдено.'}
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                variant="primary"
                onClick={() => void fetchOrder()}
                leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
              >
                Спробувати ще раз
              </Button>
              <Link to={backTo}>
                <Button variant="outline">{backLabel}</Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <PrintDocumentLayout
      pageTitle={`RigLab — Накладна ${order.orderNumber}`}
      documentTitle="Товарний чек / Видаткова накладна"
      documentSubtitle="Реалізація комп’ютерних комплектуючих та сервісних послуг"
      documentCode={`№ ${order.orderNumber}`}
      generatedAt={order.createdAt}
      headerRightExtra={<StatusBadge kind="order" status={order.status} />}
      backTo={backTo}
      backLabel={backLabel}
      footerNote={`Товарний чек до замовлення № ${order.orderNumber}. Зберігайте документ протягом гарантійного періоду.`}
    >
      {/* Cancelled Notice */}
      {order.status === 'CANCELLED' && (
        <div className="print-avoid-break rounded-lg border border-[#fecaca] bg-[#fef2f2] px-4 py-2.5 text-xs font-medium text-[#b91c1c]">
          УВАГА: Замовлення № {order.orderNumber} скасовано. Товарні залишки повернуто на склад;
          документ має виключно інформаційний статус.
        </div>
      )}

      {/* Parties & Delivery Requisites */}
      <section className="print-avoid-break grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-[#cbd5e1] bg-[#f8fafc] p-3.5 text-xs leading-5">
          <p className="font-mono text-[11px] font-semibold tracking-[0.03em] text-[#475569] uppercase">
            Постачальник та покупець
          </p>
          <div className="mt-2 space-y-2">
            <div>
              <p className="text-[11px] text-[#475569]">Постачальник</p>
              <p className="font-semibold text-[#11161f]">ТОВ «РігЛаб Україна»</p>
              <p className="text-[11px] text-[#334155]">
                ЄДРПОУ 44819205 · м. Львів, вул. Степана Бандери, 12
              </p>
            </div>
            <div className="border-t border-[#e2e8f0] pt-2">
              <p className="text-[11px] text-[#475569]">Покупець (отримувач)</p>
              <p className="font-semibold text-[#11161f]">{order.customerName}</p>
              <p className="font-mono text-[11px] tabular-nums text-[#334155]">
                {order.customerPhone} · {order.customerEmail}
              </p>
              <p className="text-[11px] text-[#475569]">
                Тип оформлення: {order.userId ? 'Зареєстрований клієнт' : 'Гостьове замовлення'}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-[#cbd5e1] bg-[#f8fafc] p-3.5 text-xs leading-5">
          <p className="font-mono text-[11px] font-semibold tracking-[0.03em] text-[#475569] uppercase">
            Умови доставки та оплати
          </p>
          <dl className="mt-2 space-y-1.5">
            <div className="flex justify-between gap-2">
              <dt className="text-[#475569]">Дата замовлення:</dt>
              <dd className="text-right font-mono tabular-nums text-[#11161f]">
                {formatDateTimeUk(order.createdAt)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#475569]">Спосіб доставки:</dt>
              <dd className="text-right font-medium text-[#11161f]">
                {DELIVERY_METHOD_LABELS_UK[order.deliveryMethod]}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="shrink-0 text-[#475569]">Адреса / відділення:</dt>
              <dd className="text-right text-[#11161f]">{order.deliveryAddress}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#475569]">Спосіб оплати:</dt>
              <dd className="text-right font-medium text-[#11161f]">
                {PAYMENT_METHOD_LABELS_UK[order.paymentMethod]}
              </dd>
            </div>
            {order.notes && (
              <div className="border-t border-[#e2e8f0] pt-1.5">
                <dt className="text-[11px] text-[#475569]">Коментар покупця:</dt>
                <dd className="mt-0.5 text-[#334155]">{order.notes}</dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      {/* Order Items Table */}
      <section className="space-y-2">
        <h2 className="print-section-title text-sm font-semibold text-[#11161f]">
          Перелік товарів та послуг
        </h2>

        <div className="print-scroll-wrap overflow-x-auto">
          <table className="print-table min-w-[580px]">
            <thead>
              <tr>
                <th className="w-8 text-center">№</th>
                <th className="w-32">Артикул (SKU)</th>
                <th>Найменування товару / послуги</th>
                <th className="w-16 text-center">К-сть</th>
                <th className="w-28 text-right">Ціна за од.</th>
                <th className="w-28 text-right">Сума</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, idx) => {
                const lineTotal = item.unitPrice * item.quantity;
                return (
                  <tr key={item.id}>
                    <td className="text-center font-mono text-xs tabular-nums text-[#475569]">
                      {idx + 1}
                    </td>
                    <td className="font-mono text-[11px] whitespace-nowrap text-[#475569]">
                      {item.skuSnapshot}
                    </td>
                    <td className="text-xs leading-4 font-medium text-[#11161f]">
                      {item.productNameSnapshot}
                    </td>
                    <td className="text-center font-mono text-xs tabular-nums whitespace-nowrap text-[#11161f]">
                      {item.quantity} шт.
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <PriceDisplay amount={item.unitPrice} size="sm" />
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <PriceDisplay amount={lineTotal} size="sm" className="font-semibold" />
                    </td>
                  </tr>
                );
              })}

              {order.includeAssembly && (
                <tr className="bg-[#f8fafc]">
                  <td className="text-center font-mono text-xs tabular-nums text-[#475569]">
                    {order.items.length + 1}
                  </td>
                  <td className="font-mono text-[11px] whitespace-nowrap text-[#475569]">
                    SRV-ASM-01
                  </td>
                  <td className="text-xs leading-4 font-medium text-[#11161f]">
                    Послуга: Професійна збірка, кабель-менеджмент та стрес-тестування ПК
                  </td>
                  <td className="text-center font-mono text-xs tabular-nums whitespace-nowrap text-[#11161f]">
                    1 посл.
                  </td>
                  <td className="text-right whitespace-nowrap">
                    <PriceDisplay amount={order.assemblyFee} size="sm" />
                  </td>
                  <td className="text-right whitespace-nowrap">
                    <PriceDisplay amount={order.assemblyFee} size="sm" className="font-semibold" />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Financial Totals */}
      <section className="print-avoid-break flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-sm space-y-1 text-xs leading-5 text-[#475569]">
          <p>
            Усього товарних найменувань:{' '}
            <span className="font-mono font-semibold tabular-nums text-[#11161f]">
              {order.items.length}
            </span>
            , загальна кількість одиниць:{' '}
            <span className="font-mono font-semibold tabular-nums text-[#11161f]">
              {totalUnits} шт.
            </span>
          </p>
          <p>Усі податки та збори включено у вартість. Одиниця розрахунку — українська гривня (₴).</p>
        </div>

        <div className="w-full max-w-xs space-y-1.5 rounded-lg border-2 border-[#11161f] bg-[#f8fafc] p-3.5 text-xs">
          <div className="flex items-center justify-between gap-4 text-[#334155]">
            <span>Товари ({totalUnits} шт.):</span>
            <span className="font-mono font-medium tabular-nums text-[#11161f]">
              {formatUah(order.subtotal)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 text-[#334155]">
            <span>Збірка та тестування ПК:</span>
            <span className="font-mono font-medium tabular-nums text-[#11161f]">
              {order.includeAssembly ? formatUah(order.assemblyFee) : 'Не замовлено'}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-t border-[#94a3b8] pt-2">
            <span className="font-semibold text-[#11161f] uppercase">Разом до сплати:</span>
            <PriceDisplay amount={order.totalAmount} size="lg" />
          </div>
        </div>
      </section>

      {/* Warranty & Signatures / Stamp Area */}
      <section className="print-avoid-break space-y-4 border-t border-[#cbd5e1] pt-4">
        <p className="text-[11px] leading-4 text-[#475569]">
          Товар отримано у повній комплектності, без зовнішніх пошкоджень. Претензій до кількості
          та якості пакування немає. Офіційна гарантія виробника (12–36 місяців залежно від категорії
          комплектуючого) діє за наявності цього товарного чека та збережених серійних номерів.
        </p>

        <div className="grid grid-cols-1 gap-6 pt-2 sm:grid-cols-2">
          {/* Seller signature + stamp box */}
          <div className="flex items-end justify-between gap-4">
            <div className="flex-1 space-y-1 text-xs">
              <p className="font-semibold text-[#11161f]">Відпустив (представник RigLab)</p>
              <div className="mt-7 border-b border-[#475569]" />
              <p className="text-[10px] text-[#475569]">(підпис, ПІБ відповідальної особи)</p>
            </div>
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-dashed border-[#64748b] text-center font-mono text-[11px] font-medium text-[#64748b]"
              aria-label="Місце для печатки"
            >
              М.П.
            </div>
          </div>

          {/* Customer signature */}
          <div className="space-y-1 text-xs">
            <p className="font-semibold text-[#11161f]">Отримав (покупець)</p>
            <div className="mt-7 border-b border-[#475569]" />
            <div className="flex items-center justify-between gap-2 text-[10px] text-[#475569]">
              <span>({order.customerName})</span>
              <span className="font-mono">«___» __________ 20___ р.</span>
            </div>
          </div>
        </div>
      </section>
    </PrintDocumentLayout>
  );
}
