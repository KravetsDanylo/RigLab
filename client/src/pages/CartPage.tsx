import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Wrench,
} from 'lucide-react';
import { ASSEMBLY_FEE_UAH } from '@riglab/shared';
import { EmptyState } from '../components/common/EmptyState';
import { PriceDisplay } from '../components/common/PriceDisplay';
import { StatusBadge } from '../components/common/StatusBadge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useCartStore } from '../store/cartStore';
import { useToastStore } from '../store/toastStore';
import { formatUah } from '../utils/formatters';

export function CartPage() {
  const navigate = useNavigate();
  const items = useCartStore((s) => s.items);
  const includeAssembly = useCartStore((s) => s.includeAssembly);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const setIncludeAssembly = useCartStore((s) => s.setIncludeAssembly);
  const clearCart = useCartStore((s) => s.clearCart);
  const getTotalItems = useCartStore((s) => s.getTotalItems);
  const getSubtotal = useCartStore((s) => s.getSubtotal);
  const getTotal = useCartStore((s) => s.getTotal);
  const pushToast = useToastStore((s) => s.push);

  const totalItems = getTotalItems();
  const subtotal = getSubtotal();
  const total = getTotal();
  const hasStockConflict = items.some(
    (entry) => entry.product.stock <= 0 || entry.quantity > entry.product.stock,
  );

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
          title="Ваш кошик порожній"
          description="Додайте комплектуючі з каталогу або зберіть готову конфігурацію в інтерактивному конфігураторі ПК."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/catalog">
                <Button variant="primary">Перейти в каталог</Button>
              </Link>
              <Link to="/configurator">
                <Button variant="outline" leftIcon={<Wrench className="h-4 w-4" />}>
                  Відкрити конфігуратор ПК
                </Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
            Кошик замовлення
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            У кошику {totalItems} од. товару. Залишки перевіряються автоматично.
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            clearCart();
            pushToast('Кошик очищено', 'info');
          }}
          leftIcon={<Trash2 className="h-4 w-4" />}
          className="text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
        >
          Очистити кошик
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Cart items + Assembly card */}
        <div className="space-y-4 lg:col-span-8">
          <div className="space-y-3">
            {items.map(({ product, quantity }) => {
              const lineTotal = product.price * quantity;
              const atMax = quantity >= product.stock;

              return (
                <Card key={product.id} padding="sm" className="sm:p-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <Link
                      to={`/product/${product.id}`}
                      className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-full w-full object-contain"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium">{product.categoryNameUk}</span>
                        <span>•</span>
                        <span className="font-mono">{product.sku}</span>
                        <StatusBadge kind="stock" stock={product.stock} showCount />
                      </div>

                      <Link
                        to={`/product/${product.id}`}
                        className="mt-1 block text-sm font-bold text-slate-900 transition-colors hover:text-indigo-600 sm:text-base dark:text-slate-100 dark:hover:text-indigo-400"
                      >
                        {product.name}
                      </Link>

                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Ціна за одиницю:{' '}
                        <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                          {formatUah(product.price)}
                        </span>
                      </div>
                    </div>

                    {/* Quantity + Subtotal + Delete */}
                    <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:shrink-0 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0 dark:border-slate-800">
                      <PriceDisplay amount={lineTotal} size="md" />

                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-950">
                          <button
                            type="button"
                            onClick={() => updateQuantity(product.id, quantity - 1)}
                            disabled={quantity <= 1}
                            aria-label="Зменшити кількість"
                            className="flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-9 text-center text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(product.id, quantity + 1)}
                            disabled={atMax}
                            aria-label="Збільшити кількість"
                            title={atMax ? `На складі доступно ${product.stock} шт.` : 'Додати 1 шт.'}
                            className="flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            removeItem(product.id);
                            pushToast(`«${product.name}» видалено з кошика`, 'info');
                          }}
                          aria-label={`Видалити ${product.name}`}
                          className="px-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Professional PC Assembly Option */}
          <Card
            padding="md"
            className={`transition-colors ${
              includeAssembly
                ? 'border-indigo-300 bg-indigo-50/50 dark:border-indigo-700 dark:bg-indigo-950/30'
                : ''
            }`}
          >
            <label className="flex cursor-pointer items-start gap-3.5 select-none">
              <input
                type="checkbox"
                checked={includeAssembly}
                onChange={(e) => setIncludeAssembly(e.target.checked)}
                className="mt-1 h-4.5 w-4.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                    <Wrench className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    Професійна збірка та стрес-тестування ПК
                  </span>
                  <span className="text-sm font-extrabold tabular-nums text-indigo-700 dark:text-indigo-300">
                    +{formatUah(ASSEMBLY_FEE_UAH)}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Інженери RigLab виконають охайний кабель-менеджмент, оновлення BIOS, налаштування
                  профілів XMP/EXPO та 2-годинне стрес-тестування під навантаженням із гарантією.
                </p>
              </div>
            </label>
          </Card>
        </div>

        {/* Summary Sidebar */}
        <aside className="lg:col-span-4">
          <Card padding="md" className="space-y-4 lg:sticky lg:top-20">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Підсумок замовлення
            </h2>

            <dl className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <dt>Товари ({totalItems} шт.)</dt>
                <dd className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatUah(subtotal)}
                </dd>
              </div>

              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <dt>Збірка та тестування ПК</dt>
                <dd className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {includeAssembly ? formatUah(ASSEMBLY_FEE_UAH) : 'Не обрано'}
                </dd>
              </div>

              <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                <div className="flex items-baseline justify-between">
                  <dt className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Разом до сплати
                  </dt>
                  <dd>
                    <PriceDisplay amount={total} size="xl" />
                  </dd>
                </div>
              </div>
            </dl>

            {hasStockConflict && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
                У кошику є товари, кількість яких перевищує складський залишок. Зменште кількість
                або видаліть відсутні позиції.
              </p>
            )}

            <Button
              variant="primary"
              size="lg"
              disabled={hasStockConflict}
              onClick={() => navigate('/checkout')}
              rightIcon={<ArrowRight className="h-4 w-4" />}
              className="w-full"
            >
              Оформити замовлення
            </Button>

            <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-slate-950/60 dark:text-slate-400">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                Офіційна гарантія від 24 до 60 місяців. Після оформлення доступний товарний чек у
                форматі A4 для друку.
              </span>
            </div>

            <div className="flex justify-between pt-1 text-xs">
              <Link
                to="/catalog"
                className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                ← Продовжити покупки
              </Link>
              <Link
                to="/configurator"
                className="font-medium text-slate-600 hover:underline dark:text-slate-400"
              >
                Конфігуратор ПК
              </Link>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
