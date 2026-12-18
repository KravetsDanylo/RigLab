import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Cpu,
  LogOut,
  Package,
  Printer,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Wrench,
  Zap,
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
  const [deletingBuildId, setDeletingBuildId] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    setLoadingOrders(true);
    ordersApi
      .listMine(token)
      .then((res) => {
        if (!cancelled) {
          setOrders(res.data);
          setLoadingOrders(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingOrders(false);
      });

    setLoadingBuilds(true);
    buildsApi
      .listMine(token)
      .then((res) => {
        if (!cancelled) {
          setBuilds(res.data);
          setLoadingBuilds(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingBuilds(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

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
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* User Hero Card */}
      <Card padding="md" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-extrabold text-white">
            {initials || 'RL'}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
                {user.name}
              </h1>
              <Badge tone={user.role === 'ADMIN' ? 'amber' : 'indigo'}>
                {user.role === 'ADMIN' ? 'Адміністратор' : 'Клієнт'}
              </Badge>
            </div>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
              {user.email}
              {user.phone ? ` · ${user.phone}` : ''}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              У системі з {formatDateUk(user.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user.role === 'ADMIN' && (
            <Link to="/admin">
              <Button variant="secondary" size="sm" leftIcon={<ShieldCheck className="h-4 w-4" />}>
                Адмін-панель
              </Button>
            </Link>
          )}
          <Link to="/configurator">
            <Button variant="outline" size="sm" leftIcon={<Wrench className="h-4 w-4" />}>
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
            leftIcon={<LogOut className="h-4 w-4" />}
            className="text-slate-600 hover:text-rose-600 dark:text-slate-300 dark:hover:text-rose-400"
          >
            Вийти
          </Button>
        </div>
      </Card>

      {/* Tabs */}
      <div className="mt-6 flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
            tab === 'orders'
              ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
              : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Package className="h-4 w-4" />
          Мої замовлення
          <Badge tone="neutral">{orders.length}</Badge>
        </button>

        <button
          type="button"
          onClick={() => setTab('builds')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
            tab === 'builds'
              ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
              : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Cpu className="h-4 w-4" />
          Збережені збірки ПК
          <Badge tone="neutral">{builds.length}</Badge>
        </button>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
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
          ) : orders.length === 0 ? (
            <EmptyState
              icon={<Package className="h-7 w-7" />}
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
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-bold text-slate-900 dark:text-slate-100">
                          {order.orderNumber}
                        </span>
                        <StatusBadge kind="order" status={order.status} />
                        {order.includeAssembly && <Badge tone="indigo">+ Збірка ПК</Badge>}
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Оформлено {formatDateTimeUk(order.createdAt)} ·{' '}
                        {DELIVERY_METHOD_LABELS_UK[order.deliveryMethod]} ·{' '}
                        {PAYMENT_METHOD_LABELS_UK[order.paymentMethod]}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        Адреса: {order.deliveryAddress}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <PriceDisplay amount={order.totalAmount} size="lg" />
                      <Link to={`/print/order/${order.id}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Printer className="h-3.5 w-3.5" />}
                        >
                          Товарний чек (A4)
                        </Button>
                      </Link>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="min-w-0">
                          <Link
                            to={`/product/${item.productId}`}
                            className="font-medium text-slate-800 hover:text-indigo-600 dark:text-slate-200 dark:hover:text-indigo-400"
                          >
                            {item.productNameSnapshot}
                          </Link>
                          <span className="ml-2 text-xs text-slate-400">
                            × {item.quantity} ({formatUah(item.unitPrice)})
                          </span>
                        </div>
                        <span className="shrink-0 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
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
        ) : builds.length === 0 ? (
          <EmptyState
            icon={<Cpu className="h-7 w-7" />}
            title="Немає збережених збірок ПК"
            description="Зберіть конфігурацію в інтерактивному конфігураторі, щоб повернутися до неї у будь-який момент."
            action={
              <Link to="/configurator">
                <Button variant="primary" leftIcon={<Wrench className="h-4 w-4" />}>
                  Відкрити конфігуратор ПК
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {builds.map((build) => (
              <Card key={build.id} padding="md" className="flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {build.name}
                      </h2>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge tone="indigo">{BUILD_PURPOSE_LABELS_UK[build.purpose]}</Badge>
                        <StatusBadge
                          kind="compatibility"
                          status={build.isCompatible ? 'COMPATIBLE' : 'INCOMPATIBLE'}
                        />
                        <Badge tone="neutral">
                          <Zap className="h-3 w-3 text-amber-500" />
                          {build.estimatedWattage} Вт
                        </Badge>
                      </div>
                    </div>
                    <PriceDisplay amount={build.totalPrice} size="md" />
                  </div>

                  <ul className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-950/60">
                    {build.items.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-2">
                        <span className="shrink-0 text-slate-500 dark:text-slate-400">
                          {CATEGORY_LABELS_UK[item.slot]}:
                        </span>
                        <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                          {item.product.name}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link to={`/configurator?buildId=${build.id}`}>
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Wrench className="h-3.5 w-3.5" />}
                      >
                        У конфігуратор
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleAddBuildToCart(build)}
                      leftIcon={<ShoppingCart className="h-3.5 w-3.5" />}
                    >
                      У кошик
                    </Button>
                    <Link to={`/print/build/${build.id}`}>
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Printer className="h-3.5 w-3.5" />}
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
                    className="px-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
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
