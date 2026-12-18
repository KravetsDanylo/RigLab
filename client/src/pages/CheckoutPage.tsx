import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  MapPin,
  Printer,
  ShoppingBag,
  Truck,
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
      pushToast(`Замовлення ${res.data.orderNumber} успішно оформлено!`, 'success');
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
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <Card padding="lg" className="space-y-6">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-slate-50">
              Замовлення успішно оформлено!
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Номер замовлення:{' '}
              <strong className="font-mono text-indigo-600 dark:text-indigo-400">
                {createdOrder.orderNumber}
              </strong>{' '}
              від {formatDateTimeUk(createdOrder.createdAt)}
            </p>
            <div className="mt-2">
              <StatusBadge kind="order" status={createdOrder.status} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-950/60">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase dark:text-slate-400">
                Отримувач
              </p>
              <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
                {createdOrder.customerName}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {createdOrder.customerPhone} · {createdOrder.customerEmail}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase dark:text-slate-400">
                Доставка та оплата
              </p>
              <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
                {DELIVERY_METHOD_LABELS_UK[createdOrder.deliveryMethod]}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {createdOrder.deliveryAddress}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Оплата: {PAYMENT_METHOD_LABELS_UK[createdOrder.paymentMethod]}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Склад замовлення
            </h2>
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {createdOrder.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                      {item.productNameSnapshot}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.skuSnapshot} · {item.quantity} × {formatUah(item.unitPrice)}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatUah(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
              {createdOrder.includeAssembly && (
                <div className="flex items-center justify-between gap-3 bg-indigo-50/50 px-4 py-2.5 text-sm dark:bg-indigo-950/30">
                  <span className="font-medium text-indigo-800 dark:text-indigo-200">
                    Професійна збірка та тестування ПК
                  </span>
                  <span className="font-semibold tabular-nums text-indigo-800 dark:text-indigo-200">
                    {formatUah(createdOrder.assemblyFee)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between px-4 py-3 text-base font-bold">
                <span>Разом до сплати</span>
                <PriceDisplay amount={createdOrder.totalAmount} size="lg" />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link to={printUrl}>
              <Button variant="primary" size="lg" leftIcon={<Printer className="h-4 w-4" />}>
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
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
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
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
            Оформлення замовлення
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Заповніть контактні дані та оберіть зручний спосіб доставки й оплати.
          </p>
        </div>
        <Link
          to="/cart"
          className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
        >
          ← Повернутися до кошика
        </Link>
      </div>

      {!user && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-900 dark:border-indigo-900/70 dark:bg-indigo-950/40 dark:text-indigo-200">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 shrink-0" />
            <span>
              Ви оформлюєте замовлення як гість. Хочете зберегти замовлення в особистому кабінеті?
            </span>
          </div>
          <Link to="/auth?redirect=/checkout" className="font-semibold underline">
            Увійти або зареєструватися
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form Column */}
        <div className="space-y-5 lg:col-span-7">
          {/* Contact Details */}
          <Card padding="md" className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              1. Контактні дані отримувача
            </h2>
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
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <Truck className="h-4 w-4 text-indigo-500" />
              2. Доставка
            </h2>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {DELIVERY_METHODS.map((method) => {
                const active = deliveryMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => handleDeliveryChange(method)}
                    className={`rounded-xl border px-3.5 py-3 text-left text-sm transition-all cursor-pointer ${
                      active
                        ? 'border-indigo-600 bg-indigo-50/70 font-semibold text-indigo-900 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-200'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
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
              leftIcon={<MapPin className="h-4 w-4" />}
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
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <CreditCard className="h-4 w-4 text-indigo-500" />
              3. Спосіб оплати
            </h2>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {PAYMENT_METHODS.map((method) => {
                const active = paymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`rounded-xl border px-3.5 py-3 text-left text-sm transition-all cursor-pointer ${
                      active
                        ? 'border-indigo-600 bg-indigo-50/70 font-semibold text-indigo-900 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-200'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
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
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              4. Додаткові побажання
            </h2>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 select-none dark:border-slate-800 dark:bg-slate-950/60">
              <span className="flex items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={includeAssembly}
                  onChange={(e) => setIncludeAssembly(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <Wrench className="h-4 w-4 text-indigo-500" />
                Збірка та тестування ПК інженерами RigLab
              </span>
              <span className="text-sm font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                +{formatUah(ASSEMBLY_FEE_UAH)}
              </span>
            </label>

            <div>
              <label
                htmlFor="order-notes"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Коментар до замовлення (необов’язково)
              </label>
              <textarea
                id="order-notes"
                rows={3}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Наприклад: прошу оновити BIOS під Ryzen 7000 перед відправкою..."
                className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </Card>
        </div>

        {/* Sticky Order Summary */}
        <aside className="lg:col-span-5">
          <Card padding="md" className="space-y-4 lg:sticky lg:top-20">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Ваше замовлення
            </h2>

            <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
              {items.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-950/60"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-11 w-11 shrink-0 rounded-lg bg-white object-contain p-1 dark:bg-slate-900"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {product.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {quantity} × {formatUah(product.price)}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatUah(product.price * quantity)}
                  </span>
                </div>
              ))}
            </div>

            <dl className="space-y-2 border-t border-slate-200 pt-3 text-sm dark:border-slate-800">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <dt>Вартість комплектуючих</dt>
                <dd className="font-semibold tabular-nums">{formatUah(subtotal)}</dd>
              </div>
              {includeAssembly && (
                <div className="flex justify-between text-indigo-700 dark:text-indigo-300">
                  <dt>Збірка та тестування ПК</dt>
                  <dd className="font-semibold tabular-nums">{formatUah(ASSEMBLY_FEE_UAH)}</dd>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
                <dt className="text-base font-bold text-slate-900 dark:text-slate-100">
                  До сплати
                </dt>
                <dd>
                  <PriceDisplay amount={total} size="xl" />
                </dd>
              </div>
            </dl>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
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

            <p className="text-center text-[11px] text-slate-400">
              Складські залишки списуються атомарно під час підтвердження замовлення.
            </p>
          </Card>
        </aside>
      </form>
    </div>
  );
}
