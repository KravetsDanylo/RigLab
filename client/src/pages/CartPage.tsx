import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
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
      <div className="space-y-6">
        <div>
          <div className="inline-flex items-center gap-2 text-xs leading-4 text-[var(--text-secondary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
            <span className="font-mono tabular-nums">Кошик RigLab · 0 позицій</span>
          </div>
          <h1 className="mt-2 text-2xl leading-tight font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
            Кошик замовлення
          </h1>
        </div>
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" strokeWidth={1.5} />}
          title="Ваш кошик порожній"
          description="Додайте комплектуючі з каталогу або зберіть готову конфігурацію в інтерактивному конфігураторі ПК."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/catalog">
                <Button variant="primary">Перейти в каталог</Button>
              </Link>
              <Link to="/configurator">
                <Button
                  variant="outline"
                  leftIcon={<Wrench className="h-4 w-4" strokeWidth={1.5} />}
                >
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 text-xs leading-4 text-[var(--text-secondary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
            <span className="font-mono tabular-nums">Кошик RigLab · {totalItems} од.</span>
          </div>
          <h1 className="mt-2 text-2xl leading-tight font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
            Кошик замовлення
          </h1>
          <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
            У кошику{' '}
            <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
              {totalItems}
            </span>{' '}
            од. товару · складські залишки перевіряються автоматично
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            clearCart();
            pushToast('Кошик очищено', 'info');
          }}
          leftIcon={<Trash2 className="h-4 w-4" strokeWidth={1.5} />}
          className="text-[var(--text-muted)] hover:text-[var(--danger)]"
        >
          Очистити кошик
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Cart items + Assembly card */}
        <div className="min-w-0 space-y-4 lg:col-span-8">
          <div className="space-y-3">
            {items.map(({ product, quantity }) => {
              const lineTotal = product.price * quantity;
              const atMax = quantity >= product.stock;

              return (
                <Card key={product.id} padding="sm">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <Link
                      to={`/product/${product.id}`}
                      className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-studio)] p-2"
                    >
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-full w-full object-contain mix-blend-multiply"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs leading-4 text-[var(--text-secondary)]">
                        <span className="font-medium">{product.categoryNameUk}</span>
                        <span className="text-[var(--text-muted)]" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-[var(--text-muted)]">
                          {product.sku}
                        </span>
                        <StatusBadge kind="stock" stock={product.stock} showCount />
                      </div>

                      <Link
                        to={`/product/${product.id}`}
                        className="mt-1 block text-sm font-medium text-[var(--text-primary)] transition-colors duration-150 hover:text-[var(--accent-text)] sm:text-base"
                      >
                        {product.name}
                      </Link>

                      <div className="mt-1 text-xs leading-4 text-[var(--text-muted)]">
                        Ціна за одиницю:{' '}
                        <span className="font-mono font-medium tabular-nums text-[var(--text-secondary)]">
                          {formatUah(product.price)}
                        </span>
                      </div>
                    </div>

                    {/* Quantity + Subtotal + Delete */}
                    <div className="flex items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-3 sm:shrink-0 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                      <PriceDisplay amount={lineTotal} size="md" />

                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(product.id, quantity - 1)}
                            disabled={quantity <= 1}
                            aria-label="Зменшити кількість"
                            className="flex h-8 w-8 items-center justify-center text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)] disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
                          >
                            <Minus className="h-4 w-4" strokeWidth={1.5} />
                          </button>
                          <span className="w-9 border-x border-[var(--border-hairline)] text-center font-mono text-sm font-medium tabular-nums text-[var(--text-primary)]">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(product.id, quantity + 1)}
                            disabled={atMax}
                            aria-label="Збільшити кількість"
                            title={atMax ? `На складі доступно ${product.stock} шт.` : 'Додати 1 шт.'}
                            className="flex h-8 w-8 items-center justify-center text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)] disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="h-4 w-4" strokeWidth={1.5} />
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
                          className="w-8 px-0 text-[var(--text-muted)] hover:text-[var(--danger)]"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.5} />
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
            className={`transition-[border-color,background-color] duration-150 ease-[var(--ease-riglab)] ${
              includeAssembly ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : ''
            }`}
          >
            <label className="flex cursor-pointer items-start gap-3 select-none">
              <input
                type="checkbox"
                checked={includeAssembly}
                onChange={(e) => setIncludeAssembly(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent)]"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                    <Wrench className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                    Професійна збірка та стрес-тестування ПК
                  </span>
                  <span className="font-mono text-sm font-medium tabular-nums text-[var(--accent-text)]">
                    +{formatUah(ASSEMBLY_FEE_UAH)}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
                  Інженери RigLab виконають охайний кабель-менеджмент, оновлення BIOS, налаштування
                  профілів XMP/EXPO та 2-годинне стрес-тестування під навантаженням із гарантією.
                </p>
              </div>
            </label>
          </Card>
        </div>

        {/* Summary Sidebar */}
        <aside className="min-w-0 lg:col-span-4">
          <Card padding="md" className="space-y-4 lg:sticky lg:top-20">
            <h2 className="text-base font-medium text-[var(--text-primary)]">
              Підсумок замовлення
            </h2>

            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2 text-[var(--text-secondary)]">
                <dt>Товари ({totalItems} шт.)</dt>
                <dd className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                  {formatUah(subtotal)}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2 text-[var(--text-secondary)]">
                <dt>Збірка та тестування ПК</dt>
                <dd
                  className={
                    includeAssembly
                      ? 'font-mono font-medium tabular-nums text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)]'
                  }
                >
                  {includeAssembly ? formatUah(ASSEMBLY_FEE_UAH) : 'Не обрано'}
                </dd>
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-3">
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="text-sm font-medium text-[var(--text-primary)]">
                    Разом до сплати
                  </dt>
                  <dd>
                    <PriceDisplay amount={total} size="xl" />
                  </dd>
                </div>
              </div>
            </dl>

            {hasStockConflict && (
              <p className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] p-3 text-xs leading-5 text-[var(--danger)]">
                У кошику є товари, кількість яких перевищує складський залишок. Зменште кількість
                або видаліть відсутні позиції.
              </p>
            )}

            <Button
              variant="primary"
              size="lg"
              disabled={hasStockConflict}
              onClick={() => navigate('/checkout')}
              rightIcon={<ArrowRight className="h-4 w-4" strokeWidth={1.5} />}
              className="w-full"
            >
              Оформити замовлення
            </Button>

            <div className="flex items-start gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3 text-xs leading-5 text-[var(--text-secondary)]">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--positive)]"
                strokeWidth={1.5}
              />
              <span>
                Офіційна гарантія від 24 до 60 місяців. Після оформлення доступний товарний чек у
                форматі A4 для друку.
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs leading-4">
              <Link
                to="/catalog"
                className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-text)] transition-opacity duration-150 hover:opacity-80"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                Продовжити покупки
              </Link>
              <Link
                to="/configurator"
                className="font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)]"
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
