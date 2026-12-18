import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Printer,
  RefreshCw,
  Search,
} from 'lucide-react';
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
import { EmptyState } from '../common/EmptyState';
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
  const [error, setError] = useState<string | null>(null);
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
    setError(null);
    try {
      const res = await adminApi.listOrders(token, {
        status: statusFilter || undefined,
        search: debouncedSearch || undefined,
      });
      setOrders(res.data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Не вдалося завантажити замовлення';
      setError(msg);
      pushToast(msg, 'error');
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

  const hasFilters = Boolean(statusFilter || debouncedSearch);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <Card padding="sm" className="flex flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Номер замовлення, ПІБ, email або телефон"
            leftIcon={<Search className="h-4 w-4" strokeWidth={1.5} />}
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
              onClick={() => void fetchOrders()}
              leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
            >
              Спробувати ще раз
            </Button>
          </div>
        </Card>
      )}

      {/* Orders List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} padding="md">
              <Skeleton className="h-14 w-full" />
            </Card>
          ))}
        </div>
      ) : !error && orders.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-5 w-5" strokeWidth={1.5} />}
          title="Замовлень не знайдено"
          description={
            hasFilters
              ? 'За заданим пошуком або статусом замовлень немає'
              : 'Нових замовлень у системі поки що немає'
          }
          action={
            hasFilters ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('');
                }}
              >
                Скинути фільтри
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const isExpanded = expandedId === order.id;
            const isCancelled = order.status === 'CANCELLED';

            return (
              <Card key={order.id} padding="none" className="overflow-hidden">
                <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-medium tabular-nums text-[var(--text-primary)]">
                        {order.orderNumber}
                      </span>
                      <StatusBadge kind="order" status={order.status} />
                      {order.includeAssembly && <Badge tone="indigo">+ Збірка ПК</Badge>}
                      <span className="font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
                        {formatDateTimeUk(order.createdAt)}
                      </span>
                    </div>

                    <div className="text-xs leading-5 text-[var(--text-secondary)]">
                      <span className="font-medium text-[var(--text-primary)]">
                        {order.customerName}
                      </span>{' '}
                      · <span className="font-mono tabular-nums">{order.customerPhone}</span> ·{' '}
                      <span className="break-all">{order.customerEmail}</span>
                    </div>

                    <div className="text-xs leading-5 text-[var(--text-muted)]">
                      {DELIVERY_METHOD_LABELS_UK[order.deliveryMethod]} ({order.deliveryAddress}) ·{' '}
                      {PAYMENT_METHOD_LABELS_UK[order.paymentMethod]}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 border-t border-[var(--border-hairline)] pt-3 sm:flex-row sm:items-center sm:justify-between lg:shrink-0 lg:border-t-0 lg:pt-0">
                    <PriceDisplay amount={order.totalAmount} size="md" />

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="min-w-40 flex-1 sm:w-44 sm:flex-none">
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
                          className="w-8 px-0"
                        >
                          <Printer className="h-4 w-4" strokeWidth={1.5} />
                        </Button>
                      </Link>

                      <Button
                        variant="ghost"
                        size="sm"
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedId(isExpanded ? null : order.id)}
                        rightIcon={
                          isExpanded ? (
                            <ChevronUp className="h-4 w-4" strokeWidth={1.5} />
                          ) : (
                            <ChevronDown className="h-4 w-4" strokeWidth={1.5} />
                          )
                        }
                      >
                        Позиції ({order.items.length})
                      </Button>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-page)] px-4 py-4 text-xs">
                    <div className="space-y-2">
                      {order.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-baseline justify-between gap-3 leading-5"
                        >
                          <div className="min-w-0 flex-1">
                            <span className="font-medium text-[var(--text-primary)]">
                              {item.productNameSnapshot}
                            </span>
                            <span className="ml-2 font-mono text-xs text-[var(--text-muted)]">
                              {item.skuSnapshot}
                            </span>
                            <span className="ml-2 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                              × {item.quantity} ({formatUah(item.unitPrice)})
                            </span>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-[var(--text-primary)]">
                            {formatUah(item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      ))}

                      {order.includeAssembly && (
                        <div className="flex items-baseline justify-between gap-3 border-t border-[var(--border-hairline)] pt-2 text-[var(--accent-text)]">
                          <span className="font-medium">Професійна збірка та тестування ПК</span>
                          <span className="shrink-0 font-mono font-medium tabular-nums">
                            {formatUah(order.assemblyFee)}
                          </span>
                        </div>
                      )}

                      {order.notes && (
                        <p className="mt-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs leading-5 text-[var(--text-secondary)]">
                          <span className="font-medium text-[var(--text-primary)]">
                            Коментар клієнта:
                          </span>{' '}
                          {order.notes}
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
