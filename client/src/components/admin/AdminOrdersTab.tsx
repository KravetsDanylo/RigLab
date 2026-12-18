import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, Printer, Search } from 'lucide-react';
import {
  DELIVERY_METHOD_LABELS_UK,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS_UK,
  PAYMENT_METHOD_LABELS_UK,
  type OrderDto,
  type OrderStatus,
} from '@riglab/shared';
import { adminApi } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import { formatDateTimeUk, formatUah } from '../../utils/formatters';
import { PriceDisplay } from '../common/PriceDisplay';
import { StatusBadge } from '../common/StatusBadge';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Skeleton } from '../ui/Skeleton';

export function AdminOrdersTab() {
  const token = useAuthStore((s) => s.token);
  const pushToast = useToastStore((s) => s.push);

  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(t);
  }, [search]);

  const fetchOrders = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await adminApi.listOrders(token, {
        status: statusFilter || undefined,
        search: debouncedSearch || undefined,
      });
      setOrders(res.data);
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Не вдалося завантажити замовлення', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter, debouncedSearch, pushToast]);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  const handleStatusChange = async (order: OrderDto, nextStatus: OrderStatus) => {
    if (!token || order.status === nextStatus) return;

    if (nextStatus === 'CANCELLED') {
      const confirmed = window.confirm(
        `Скасувати замовлення ${order.orderNumber}? Складські залишки по всіх позиціях будуть автоматично повернені, а повторне відкриття замовлення буде недоступним.`,
      );
      if (!confirmed) return;
    }

    setUpdatingId(order.id);
    try {
      const res = await adminApi.updateOrderStatus(order.id, nextStatus, token);
      setOrders((prev) => prev.map((item) => (item.id === order.id ? res.data : item)));
      pushToast(
        nextStatus === 'CANCELLED'
          ? `Замовлення ${order.orderNumber} скасовано, залишки повернено на склад`
          : `Статус замовлення ${order.orderNumber} змінено на «${ORDER_STATUS_LABELS_UK[nextStatus]}»`,
        'success',
      );
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Не вдалося змінити статус', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <Card padding="sm" className="flex flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Пошук за номером замовлення, ПІБ клієнта, email або телефоном..."
            leftIcon={<Search className="h-4 w-4" />}
            aria-label="Пошук замовлень"
          />
        </div>
        <div className="w-full sm:w-52">
          <Select
            aria-label="Фільтр за статусом замовлення"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as OrderStatus | '')}
          >
            <option value="">Усі статуси</option>
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {ORDER_STATUS_LABELS_UK[st]}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {/* Orders List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} padding="md">
              <Skeleton className="h-14 w-full" />
            </Card>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <Card padding="lg" className="text-center text-sm text-slate-500 dark:text-slate-400">
          Замовлень за заданим фільтром не знайдено.
        </Card>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const isExpanded = expandedId === order.id;
            const isCancelled = order.status === 'CANCELLED';

            return (
              <Card key={order.id} padding="none" className="overflow-hidden">
                <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
                        {order.orderNumber}
                      </span>
                      <StatusBadge kind="order" status={order.status} />
                      {order.includeAssembly && <Badge tone="indigo">+ Збірка ПК</Badge>}
                      <span className="text-xs text-slate-400">
                        {formatDateTimeUk(order.createdAt)}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      <strong>{order.customerName}</strong> · {order.customerPhone} ·{' '}
                      {order.customerEmail}
                    </div>

                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {DELIVERY_METHOD_LABELS_UK[order.deliveryMethod]} ({order.deliveryAddress}) ·{' '}
                      {PAYMENT_METHOD_LABELS_UK[order.paymentMethod]}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
                    <PriceDisplay amount={order.totalAmount} size="md" />

                    <div className="w-44">
                      <Select
                        aria-label={`Змінити статус замовлення ${order.orderNumber}`}
                        value={order.status}
                        disabled={isCancelled || updatingId === order.id}
                        onChange={(e) => handleStatusChange(order, e.target.value as OrderStatus)}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {ORDER_STATUS_LABELS_UK[st]}
                          </option>
                        ))}
                      </Select>
                    </div>

                    <Link to={`/print/order/${order.id}`}>
                      <Button
                        variant="outline"
                        size="sm"
                        title="Друкувати накладну (A4)"
                        aria-label={`Друкувати накладну ${order.orderNumber}`}
                        className="px-2.5"
                      >
                        <Printer className="h-4 w-4" />
                      </Button>
                    </Link>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setExpandedId(isExpanded ? null : order.id)}
                      rightIcon={
                        isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )
                      }
                    >
                      Позиції ({order.items.length})
                    </Button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
                    <div className="space-y-1.5">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-3">
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {item.productNameSnapshot}
                            </span>
                            <span className="ml-2 font-mono text-[11px] text-slate-400">
                              {item.skuSnapshot}
                            </span>
                            <span className="ml-2 text-slate-500">
                              × {item.quantity} ({formatUah(item.unitPrice)})
                            </span>
                          </div>
                          <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                            {formatUah(item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      ))}
                      {order.includeAssembly && (
                        <div className="flex items-center justify-between pt-1 text-indigo-700 dark:text-indigo-300">
                          <span className="font-medium">Професійна збірка та тестування ПК</span>
                          <span className="font-semibold tabular-nums">
                            {formatUah(order.assemblyFee)}
                          </span>
                        </div>
                      )}
                      {order.notes && (
                        <p className="mt-2 rounded-lg bg-white p-2 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                          <strong>Коментар клієнта:</strong> {order.notes}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
