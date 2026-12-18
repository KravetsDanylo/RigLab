import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Cpu,
  LogOut,
  Package,
  Printer,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  BUILD_PURPOSE_LABELS_UK,
  CATEGORY_LABELS_UK,
  DELIVERY_METHOD_LABELS_UK,
  PAYMENT_METHOD_LABELS_UK,
  type OrderDto,
  type SavedBuildDto,
} from '@riglab/shared';
import { EmptyState } from '../components/common/EmptyState';
import { PriceDisplay } from '../components/common/PriceDisplay';
import { StatusBadge } from '../components/common/StatusBadge';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { buildsApi, ordersApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useCartStore } from '../store/cartStore';
import { useToastStore } from '../store/toastStore';
import { formatDateTimeUk, formatDateUk, formatUah } from '../utils/formatters';

type ProfileTab = 'orders' | 'builds';

export function ProfilePage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const logout = useAuthStore((s) => s.logout);
  const addManyItems = useCartStore((s) => s.addManyItems);
  const pushToast = useToastStore((s) => s.push);

  const [tab, setTab] = useState<ProfileTab>('orders');
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [builds, setBuilds] = useState<SavedBuildDto[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingBuilds, setLoadingBuilds] = useState(true);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [buildsError, setBuildsError] = useState<string | null>(null);
  const [deletingBuildId, setDeletingBuildId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!token) return;
    setLoadingOrders(true);
    setOrdersError(null);
    try {
      const res = await ordersApi.listMine(token);
      setOrders(res.data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Не вдалося завантажити історію замовлень';
      setOrdersError(msg);
      pushToast(msg, 'error');
    } finally {
      setLoadingOrders(false);
    }
  }, [token, pushToast]);

  const loadBuilds = useCallback(async () => {
    if (!token) return;
    setLoadingBuilds(true);
    setBuildsError(null);
    try {
      const res = await buildsApi.listMine(token);
      setBuilds(res.data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Не вдалося завантажити збережені збірки';
      setBuildsError(msg);
      pushToast(msg, 'error');
    } finally {
      setLoadingBuilds(false);
    }
  }, [token, pushToast]);

  useEffect(() => {
    void loadOrders();
    void loadBuilds();
  }, [loadOrders, loadBuilds]);

  if (!user || !token) {
    return <Navigate to="/auth?redirect=/profile" replace />;
  }

  const handleDeleteBuild = async (build: SavedBuildDto) => {
    setDeletingBuildId(build.id);
    try {
      await buildsApi.remove(build.id, token);
      setBuilds((prev) => prev.filter((item) => item.id !== build.id));
      pushToast(`Збірку «${build.name}» видалено`, 'info');
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Не вдалося видалити збірку', 'error');
    } finally {
      setDeletingBuildId(null);
    }
  };

  const handleAddBuildToCart = (build: SavedBuildDto) => {
    const inStock = build.items.map((item) => item.product).filter((p) => p.stock > 0);
    if (inStock.length === 0) {
      pushToast('Товарів із цієї збірки наразі немає в наявності', 'warning');
      return;
    }
    addManyItems(inStock);
    pushToast(`Компоненти збірки «${build.name}» додано в кошик`, 'success');
    navigate('/cart');
  };

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="space-y-6">
      {/* User Hero Card */}
      <Card
        padding="md"
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--text-primary)] font-mono text-base font-medium text-[var(--bg-surface)]">
            {initials || 'RL'}
          </div>
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 text-xs leading-4 text-[var(--text-secondary)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
              <span className="font-mono tabular-nums">
                Особистий кабінет · з {formatDateUk(user.createdAt)}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl leading-tight font-medium tracking-[-0.01em] text-[var(--text-primary)] sm:text-2xl">
                {user.name}
              </h1>
              <Badge tone={user.role === 'ADMIN' ? 'amber' : 'indigo'}>
                {user.role === 'ADMIN' ? 'Адміністратор' : 'Клієнт'}
              </Badge>
            </div>
            <p className="mt-1 truncate text-sm tabular-nums text-[var(--text-secondary)]">
              {user.email}
              {user.phone ? ` · ${user.phone}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user.role === 'ADMIN' && (
            <Link to="/admin">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<ShieldCheck className="h-4 w-4" strokeWidth={1.5} />}
              >
                Адмін-панель
              </Button>
            </Link>
          )}
          <Link to="/configurator">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Wrench className="h-4 w-4" strokeWidth={1.5} />}
            >
              Конфігуратор ПК
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              logout();
              pushToast('Ви вийшли з облікового запису', 'info');
              navigate('/');
            }}
            leftIcon={<LogOut className="h-4 w-4" strokeWidth={1.5} />}
            className="text-[var(--text-muted)] hover:text-[var(--danger)]"
          >
            Вийти
          </Button>
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-[var(--border-hairline)]">
        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium whitespace-nowrap transition-colors duration-150 ease-[var(--ease-riglab)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)] sm:px-4 cursor-pointer ${
            tab === 'orders'
              ? 'border-[var(--accent)] text-[var(--text-primary)]'
              : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Package className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
          <span>Мої замовлення</span>
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-raised)] px-1.5 font-mono text-xs leading-4 tabular-nums text-[var(--text-secondary)]">
            {orders.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTab('builds')}
          className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium whitespace-nowrap transition-colors duration-150 ease-[var(--ease-riglab)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)] sm:px-4 cursor-pointer ${
            tab === 'builds'
              ? 'border-[var(--accent)] text-[var(--text-primary)]'
              : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Cpu className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
          <span>Збережені збірки ПК</span>
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-raised)] px-1.5 font-mono text-xs leading-4 tabular-nums text-[var(--text-secondary)]">
            {builds.length}
          </span>
        </button>
      </div>

      {/* Tab Content */}
      <div>
        {tab === 'orders' ? (
          loadingOrders ? (
            <div className="space-y-4">
              {Array.from({ length: 2 }).map((_, i) => (
                <Card key={i} padding="md">
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="mt-3 h-20 w-full" />
                </Card>
              ))}
            </div>
          ) : ordersError ? (
            <Card className="border-[var(--danger-border)] bg-[var(--danger-soft)]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-[var(--danger)]">
                  <AlertCircle className="h-5 w-5 shrink-0" strokeWidth={1.5} />
                  <p className="text-sm font-medium">{ordersError}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void loadOrders()}
                  leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
                >
                  Спробувати ще раз
                </Button>
              </div>
            </Card>
          ) : orders.length === 0 ? (
            <EmptyState
              icon={<Package className="h-5 w-5" strokeWidth={1.5} />}
              title="Історія замовлень порожня"
              description="Ви ще не оформлювали замовлень. Оберіть комплектуючі в каталозі або зберіть ПК у конфігураторі."
              action={
                <Link to="/catalog">
                  <Button variant="primary">Перейти до каталогу</Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <Card key={order.id} padding="md" className="space-y-4">
                  <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-medium tabular-nums text-[var(--text-primary)] sm:text-base">
                          {order.orderNumber}
                        </span>
                        <StatusBadge kind="order" status={order.status} />
                        {order.includeAssembly && <Badge tone="indigo">+ Збірка ПК</Badge>}
                      </div>
                      <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
                        Оформлено{' '}
                        <span className="font-mono tabular-nums text-[var(--text-primary)]">
                          {formatDateTimeUk(order.createdAt)}
                        </span>{' '}
                        · {DELIVERY_METHOD_LABELS_UK[order.deliveryMethod]} ·{' '}
                        {PAYMENT_METHOD_LABELS_UK[order.paymentMethod]}
                      </p>
                      <p className="mt-1 text-xs leading-4 text-[var(--text-muted)]">
                        Адреса: {order.deliveryAddress}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:shrink-0 sm:flex-col sm:items-end">
                      <PriceDisplay amount={order.totalAmount} size="lg" />
                      <Link to={`/print/order/${order.id}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Printer className="h-4 w-4" strokeWidth={1.5} />}
                        >
                          Товарний чек (A4)
                        </Button>
                      </Link>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-baseline justify-between gap-3 text-sm"
                      >
                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/product/${item.productId}`}
                            className="font-medium text-[var(--text-primary)] transition-colors duration-150 hover:text-[var(--accent-text)]"
                          >
                            {item.productNameSnapshot}
                          </Link>
                          <span className="ml-2 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                            × {item.quantity} ({formatUah(item.unitPrice)})
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-sm font-medium tabular-nums text-[var(--text-primary)]">
                          {formatUah(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          )
        ) : loadingBuilds ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <Card key={i} padding="md">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="mt-3 h-28 w-full" />
              </Card>
            ))}
          </div>
        ) : buildsError ? (
          <Card className="border-[var(--danger-border)] bg-[var(--danger-soft)]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-[var(--danger)]">
                <AlertCircle className="h-5 w-5 shrink-0" strokeWidth={1.5} />
                <p className="text-sm font-medium">{buildsError}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void loadBuilds()}
                leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
              >
                Спробувати ще раз
              </Button>
            </div>
          </Card>
        ) : builds.length === 0 ? (
          <EmptyState
            icon={<Cpu className="h-5 w-5" strokeWidth={1.5} />}
            title="Немає збережених збірок ПК"
            description="Зберіть конфігурацію в інтерактивному конфігураторі, щоб повернутися до неї у будь-який момент."
            action={
              <Link to="/configurator">
                <Button
                  variant="primary"
                  leftIcon={<Wrench className="h-4 w-4" strokeWidth={1.5} />}
                >
                  Відкрити конфігуратор ПК
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {builds.map((build) => (
              <Card key={build.id} padding="md" className="flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-medium text-[var(--text-primary)]">
                        {build.name}
                      </h2>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Badge tone="indigo">{BUILD_PURPOSE_LABELS_UK[build.purpose]}</Badge>
                        <StatusBadge
                          kind="compatibility"
                          status={build.isCompatible ? 'COMPATIBLE' : 'INCOMPATIBLE'}
                        />
                        <Badge tone="neutral">
                          <span className="font-mono tabular-nums">
                            {build.estimatedWattage} Вт
                          </span>
                        </Badge>
                      </div>
                    </div>
                    <div className="shrink-0">
                      <PriceDisplay amount={build.totalPrice} size="md" />
                    </div>
                  </div>

                  <ul className="space-y-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3 text-xs leading-4">
                    {build.items.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-3">
                        <span className="shrink-0 text-[var(--text-muted)]">
                          {CATEGORY_LABELS_UK[item.slot]}
                        </span>
                        <span className="truncate font-medium text-[var(--text-primary)]">
                          {item.product.name}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/configurator?buildId=${build.id}`}>
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Wrench className="h-4 w-4" strokeWidth={1.5} />}
                      >
                        У конфігуратор
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleAddBuildToCart(build)}
                      leftIcon={<ShoppingCart className="h-4 w-4" strokeWidth={1.5} />}
                    >
                      У кошик
                    </Button>
                    <Link to={`/print/build/${build.id}`}>
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Printer className="h-4 w-4" strokeWidth={1.5} />}
                      >
                        Друк
                      </Button>
                    </Link>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    loading={deletingBuildId === build.id}
                    onClick={() => handleDeleteBuild(build)}
                    aria-label={`Видалити збірку ${build.name}`}
                    className="w-8 px-0 text-[var(--text-muted)] hover:text-[var(--danger)]"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
