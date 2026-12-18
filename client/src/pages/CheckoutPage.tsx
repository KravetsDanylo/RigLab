import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Printer,
  ShoppingBag,
  UserCheck,
  Wrench,
} from 'lucide-react';
import {
  ASSEMBLY_FEE_UAH,
  DELIVERY_METHODS,
  DELIVERY_METHOD_LABELS_UK,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS_UK,
  type DeliveryMethod,
  type OrderDto,
  type PaymentMethod,
} from '@riglab/shared';
import { EmptyState } from '../components/common/EmptyState';
import { PriceDisplay } from '../components/common/PriceDisplay';
import { StatusBadge } from '../components/common/StatusBadge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { ordersApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useCartStore } from '../store/cartStore';
import { useToastStore } from '../store/toastStore';
import { formatDateTimeUk, formatUah } from '../utils/formatters';

const PICKUP_DEFAULT_ADDRESS = 'м. Львів, вул. Степана Бандери, 12 (магазин RigLab)';

export function CheckoutPage() {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);

  const items = useCartStore((s) => s.items);
  const includeAssembly = useCartStore((s) => s.includeAssembly);
  const setIncludeAssembly = useCartStore((s) => s.setIncludeAssembly);
  const clearCart = useCartStore((s) => s.clearCart);
  const getSubtotal = useCartStore((s) => s.getSubtotal);
  const getTotal = useCartStore((s) => s.getTotal);
  const pushToast = useToastStore((s) => s.push);

  const [customerName, setCustomerName] = useState(user?.name ?? '');
  const [customerEmail, setCustomerEmail] = useState(user?.email ?? '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone ?? '');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('NOVA_POSHTA');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CARD_DEMO');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<OrderDto | null>(null);

  useEffect(() => {
    if (!user) return;
    setCustomerName((prev) => prev || user.name);
    setCustomerEmail((prev) => prev || user.email);
    setCustomerPhone((prev) => prev || user.phone || '');
  }, [user]);

  const handleDeliveryChange = (method: DeliveryMethod) => {
    setDeliveryMethod(method);
    if (method === 'PICKUP' && deliveryAddress.trim().length === 0) {
      setDeliveryAddress(PICKUP_DEFAULT_ADDRESS);
    } else if (method !== 'PICKUP' && deliveryAddress === PICKUP_DEFAULT_ADDRESS) {
      setDeliveryAddress('');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError('Кошик порожній.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await ordersApi.create(
        {
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          deliveryMethod,
          deliveryAddress: deliveryAddress.trim(),
          paymentMethod,
          includeAssembly,
          notes: notes.trim() || undefined,
          items: items.map((entry) => ({
            productId: entry.product.id,
            quantity: entry.quantity,
          })),
        },
        token,
      );

      setCreatedOrder(res.data);
      clearCart();
      pushToast(`Замовлення ${res.data.orderNumber} оформлено`, 'success');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Не вдалося оформити замовлення');
    } finally {
      setSubmitting(false);
    }
  };

  // Confirmation Screen
  if (createdOrder) {
    const printUrl = createdOrder.guestAccessToken
      ? `/print/order/${createdOrder.id}?token=${encodeURIComponent(createdOrder.guestAccessToken)}`
      : `/print/order/${createdOrder.id}`;

    return (
      <div className="mx-auto max-w-3xl">
        <Card padding="lg" className="space-y-6">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--positive-border)] bg-[var(--positive-soft)] text-[var(--positive)]">
              <CheckCircle2 className="h-6 w-6" strokeWidth={1.5} />
            </div>
            <h1 className="mt-4 text-2xl leading-tight font-medium tracking-[-0.02em] text-[var(--text-primary)]">
              Замовлення оформлено
            </h1>
            <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
              Номер замовлення:{' '}
              <span className="font-mono font-medium tabular-nums text-[var(--accent-text)]">
                {createdOrder.orderNumber}
              </span>{' '}
              ·{' '}
              <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                {formatDateTimeUk(createdOrder.createdAt)}
              </span>
            </p>
            <div className="mt-3">
              <StatusBadge kind="order" status={createdOrder.status} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs leading-4 font-medium text-[var(--text-muted)]">Отримувач</p>
              <p className="mt-1 font-medium text-[var(--text-primary)]">
                {createdOrder.customerName}
              </p>
              <p className="mt-1 text-xs leading-5 tabular-nums text-[var(--text-secondary)]">
                {createdOrder.customerPhone} · {createdOrder.customerEmail}
              </p>
            </div>
            <div>
              <p className="text-xs leading-4 font-medium text-[var(--text-muted)]">
                Доставка та оплата
              </p>
              <p className="mt-1 font-medium text-[var(--text-primary)]">
                {DELIVERY_METHOD_LABELS_UK[createdOrder.deliveryMethod]}
              </p>
              <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
                {createdOrder.deliveryAddress}
              </p>
              <p className="mt-1 text-xs leading-4 text-[var(--text-muted)]">
                Оплата: {PAYMENT_METHOD_LABELS_UK[createdOrder.paymentMethod]}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-medium text-[var(--text-primary)]">Склад замовлення</h2>
            <div className="divide-y divide-[var(--border-hairline)] overflow-hidden rounded-lg border border-[var(--border-hairline)]">
              {createdOrder.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[var(--text-primary)]">
                      {item.productNameSnapshot}
                    </p>
                    <p className="mt-0.5 font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
                      {item.skuSnapshot} · {item.quantity} × {formatUah(item.unitPrice)}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-medium tabular-nums text-[var(--text-primary)]">
                    {formatUah(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
              {createdOrder.includeAssembly && (
                <div className="flex items-center justify-between gap-3 bg-[var(--accent-soft)] px-4 py-3 text-sm">
                  <span className="font-medium text-[var(--accent-text)]">
                    Професійна збірка та тестування ПК
                  </span>
                  <span className="font-mono font-medium tabular-nums text-[var(--accent-text)]">
                    {formatUah(createdOrder.assemblyFee)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 bg-[var(--bg-page)] px-4 py-3 text-sm font-medium text-[var(--text-primary)]">
                <span>Разом до сплати</span>
                <PriceDisplay amount={createdOrder.totalAmount} size="lg" />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link to={printUrl}>
              <Button
                variant="primary"
                size="lg"
                leftIcon={<Printer className="h-4 w-4" strokeWidth={1.5} />}
              >
                Друкувати товарний чек (A4)
              </Button>
            </Link>
            {user && (
              <Link to="/profile">
                <Button variant="outline" size="lg">
                  Перейти до моїх замовлень
                </Button>
              </Link>
            )}
            <Link to="/catalog">
              <Button variant="ghost" size="lg">
                Повернутися в каталог
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  // Empty Cart Guard
  if (items.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <div className="inline-flex items-center gap-2 text-xs leading-4 text-[var(--text-secondary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
            <span className="font-mono">Оформлення · RigLab</span>
          </div>
          <h1 className="mt-2 text-2xl leading-tight font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
            Оформлення замовлення
          </h1>
        </div>
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" strokeWidth={1.5} />}
          title="Немає товарів для оформлення"
          description="Додайте комплектуючі до кошика перед переходом до оформлення замовлення."
          action={
            <Link to="/catalog">
              <Button variant="primary">Відкрити каталог</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const subtotal = getSubtotal();
  const total = getTotal();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 text-xs leading-4 text-[var(--text-secondary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
            <span className="font-mono tabular-nums">
              Оформлення · {items.length} поз.
            </span>
          </div>
          <h1 className="mt-2 text-2xl leading-tight font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
            Оформлення замовлення
          </h1>
          <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
            Заповніть контактні дані та оберіть зручний спосіб доставки й оплати
          </p>
        </div>
        <Link
          to="/cart"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-text)] transition-opacity duration-150 hover:opacity-80"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          Повернутися до кошика
        </Link>
      </div>

      {!user && (
        <Card padding="sm" className="border-l-[3px] border-l-[var(--accent)]">
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2 text-[var(--text-secondary)]">
              <UserCheck className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
              <span>
                Ви оформлюєте замовлення як гість. Хочете зберегти історію в особистому кабінеті?
              </span>
            </div>
            <Link
              to="/auth?redirect=/checkout"
              className="shrink-0 font-medium text-[var(--accent-text)] transition-opacity duration-150 hover:opacity-80"
            >
              Увійти або зареєструватися
            </Link>
          </div>
        </Card>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form Column */}
        <div className="min-w-0 space-y-5 lg:col-span-7">
          {/* Contact Details */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
                01
              </span>
              <h2 className="text-base font-medium text-[var(--text-primary)]">
                Контактні дані отримувача
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  label="Прізвище та ім’я"
                  name="customerName"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Петренко Олександр"
                  required
                  minLength={2}
                />
              </div>
              <Input
                label="Електронна пошта"
                name="customerEmail"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="name@example.com"
                required
              />
              <Input
                label="Номер телефону"
                name="customerPhone"
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+380671234567"
                required
                minLength={7}
              />
            </div>
          </Card>

          {/* Delivery Method */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
                02
              </span>
              <h2 className="text-base font-medium text-[var(--text-primary)]">Доставка</h2>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {DELIVERY_METHODS.map((method) => {
                const active = deliveryMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => handleDeliveryChange(method)}
                    className={`rounded-lg border px-3 py-3 text-left text-sm transition-[border-color,background-color,color] duration-150 ease-[var(--ease-riglab)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--accent-text)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {DELIVERY_METHOD_LABELS_UK[method]}
                  </button>
                );
              })}
            </div>

            <Input
              label={
                deliveryMethod === 'NOVA_POSHTA'
                  ? 'Місто та номер відділення Нової Пошти'
                  : deliveryMethod === 'PICKUP'
                    ? 'Пункт самовивозу'
                    : 'Адреса кур’єрської доставки'
              }
              name="deliveryAddress"
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              leftIcon={<MapPin className="h-4 w-4" strokeWidth={1.5} />}
              placeholder={
                deliveryMethod === 'NOVA_POSHTA'
                  ? 'м. Львів, відділення №12'
                  : 'м. Львів, вул. Городоцька, 45, кв. 18'
              }
              required
              minLength={3}
            />
          </Card>

          {/* Payment Method */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
                03
              </span>
              <h2 className="text-base font-medium text-[var(--text-primary)]">Спосіб оплати</h2>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {PAYMENT_METHODS.map((method) => {
                const active = paymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`rounded-lg border px-3 py-3 text-left text-sm transition-[border-color,background-color,color] duration-150 ease-[var(--ease-riglab)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--accent-text)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {PAYMENT_METHOD_LABELS_UK[method]}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Extra notes & assembly toggle */}
          <Card padding="md" className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
                04
              </span>
              <h2 className="text-base font-medium text-[var(--text-primary)]">
                Додаткові побажання
              </h2>
            </div>

            <label
              className={`flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-lg border px-3 py-3 transition-[border-color,background-color] duration-150 ease-[var(--ease-riglab)] select-none ${
                includeAssembly
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-page)] hover:border-[var(--border-strong)]'
              }`}
            >
              <span className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={includeAssembly}
                  onChange={(e) => setIncludeAssembly(e.target.checked)}
                  className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent)]"
                />
                <Wrench className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                <span>Збірка та тестування ПК інженерами RigLab</span>
              </span>
              <span className="font-mono text-sm font-medium tabular-nums text-[var(--accent-text)]">
                +{formatUah(ASSEMBLY_FEE_UAH)}
              </span>
            </label>

            <div>
              <label
                htmlFor="order-notes"
                className="mb-2 block text-sm font-medium text-[var(--text-secondary)]"
              >
                Коментар до замовлення (необов’язково)
              </label>
              <textarea
                id="order-notes"
                rows={3}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Наприклад: оновити BIOS під Ryzen 7000 перед відправкою"
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-[border-color,box-shadow] duration-150 ease-[var(--ease-riglab)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
              />
            </div>
          </Card>
        </div>

        {/* Sticky Order Summary */}
        <aside className="min-w-0 lg:col-span-5">
          <Card padding="md" className="space-y-4 lg:sticky lg:top-20">
            <h2 className="text-base font-medium text-[var(--text-primary)]">Ваше замовлення</h2>

            <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {items.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[var(--border-hairline)] bg-[var(--bg-studio)] p-1">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-full w-full object-contain mix-blend-multiply"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs leading-4 font-medium text-[var(--text-primary)]">
                        {product.name}
                      </p>
                      <p className="mt-1 font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
                        {quantity} × {formatUah(product.price)}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-[var(--text-primary)]">
                    {formatUah(product.price * quantity)}
                  </span>
                </div>
              ))}
            </div>

            <dl className="space-y-2 border-t border-[var(--border-hairline)] pt-3 text-sm">
              <div className="flex justify-between gap-2 text-[var(--text-secondary)]">
                <dt>Вартість комплектуючих</dt>
                <dd className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                  {formatUah(subtotal)}
                </dd>
              </div>
              {includeAssembly && (
                <div className="flex justify-between gap-2 text-[var(--accent-text)]">
                  <dt>Збірка та тестування ПК</dt>
                  <dd className="font-mono font-medium tabular-nums">
                    {formatUah(ASSEMBLY_FEE_UAH)}
                  </dd>
                </div>
              )}
              <div className="flex items-baseline justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                <dt className="text-sm font-medium text-[var(--text-primary)]">До сплати</dt>
                <dd>
                  <PriceDisplay amount={total} size="xl" />
                </dd>
              </div>
            </dl>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] p-3 text-xs leading-5 text-[var(--danger)]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>{error}</span>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              className="w-full"
            >
              Підтвердити замовлення
            </Button>

            <p className="text-center text-xs leading-4 text-[var(--text-muted)]">
              Складські залишки списуються атомарно під час підтвердження замовлення
            </p>
          </Card>
        </aside>
      </form>
    </div>
  );
}
