import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check, Scale, ShoppingCart, Star, Wrench } from 'lucide-react';
import type { ProductDto } from '@riglab/shared';
import { useCartStore } from '../../store/cartStore';
import { useCompareStore } from '../../store/compareStore';
import { useConfiguratorStore } from '../../store/configuratorStore';
import { useToastStore } from '../../store/toastStore';
import { getKeySpecBadges } from '../../utils/formatters';
import { Button } from '../ui/Button';
import { PriceDisplay } from './PriceDisplay';
import { SpecBadge } from './SpecBadge';
import { StatusBadge } from './StatusBadge';

interface ProductCardProps {
  product: ProductDto;
  customAction?: ReactNode;
  compatibilityNote?: ReactNode;
  compact?: boolean;
}

export function ProductCard({
  product,
  customAction,
  compatibilityNote,
  compact = false,
}: ProductCardProps) {
  const addItem = useCartStore((s) => s.addItem);
  const toggleCompare = useCompareStore((s) => s.toggleProduct);
  const isCompared = useCompareStore((s) => s.items.some((item) => item.id === product.id));
  const setSlot = useConfiguratorStore((s) => s.setSlot);
  const isInBuild = useConfiguratorStore((s) => s.slots[product.categorySlug]?.id === product.id);
  const pushToast = useToastStore((s) => s.push);

  const specBadges = getKeySpecBadges(product);

  const handleAddToCart = () => {
    const res = addItem(product, 1);
    if (res.added) {
      pushToast(`«${product.name}» додано в кошик`, 'success');
    } else {
      pushToast(res.reason ?? 'Не вдалося додати товар', 'warning');
    }
  };

  const handleToggleCompare = () => {
    const res = toggleCompare(product);
    pushToast(res.message, res.status === 'limit_reached' ? 'warning' : 'info');
  };

  const handleAddToBuild = () => {
    setSlot(product.categorySlug, product);
    pushToast(`«${product.name}» встановлено у конфігуратор ПК`, 'success');
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] [box-shadow:var(--shadow-card)] transition-[border-color,box-shadow] duration-150 ease-[var(--ease-riglab)] hover:border-[var(--border-strong)] hover:[box-shadow:var(--shadow-card-hover)]">
      <Link
        to={`/product/${product.id}`}
        className={`block overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--bg-studio)] ${
          compact ? 'aspect-4/3 p-4' : 'aspect-4/3 p-5'
        }`}
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-contain dark:brightness-[0.95]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <StatusBadge kind="stock" stock={product.stock} />
          <span className="inline-flex items-center gap-1 font-mono text-xs leading-4 tabular-nums text-[var(--text-secondary)]">
            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" strokeWidth={1.5} />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 text-xs leading-4">
          <span className="font-medium text-[var(--text-secondary)]">{product.brand}</span>
          <span className="truncate font-mono text-[var(--text-muted)]">{product.sku}</span>
        </div>

        <Link
          to={`/product/${product.id}`}
          className="mt-1 line-clamp-2 text-sm leading-5 font-medium text-[var(--text-primary)] transition-colors duration-150 hover:text-[var(--accent-text)]"
        >
          {product.name}
        </Link>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {specBadges.map((label) => (
            <SpecBadge key={label} label={label} />
          ))}
        </div>

        {compatibilityNote && <div className="mt-3">{compatibilityNote}</div>}

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
            <PriceDisplay amount={product.price} size="lg" />
            <span className="font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
              Індекс {product.performanceScore}/100
            </span>
          </div>

          {customAction ? (
            <div className="mt-3">{customAction}</div>
          ) : (
            <div className="mt-3 flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                disabled={product.stock <= 0}
                onClick={handleAddToCart}
                leftIcon={<ShoppingCart className="h-4 w-4" strokeWidth={1.5} />}
                className="flex-1"
              >
                У кошик
              </Button>
              <Button
                variant={isInBuild ? 'secondary' : 'outline'}
                size="sm"
                onClick={handleAddToBuild}
                title="Додати у конфігуратор ПК"
                aria-label="Додати у конфігуратор ПК"
                className="w-8 px-0"
              >
                {isInBuild ? (
                  <Check className="h-4 w-4" strokeWidth={1.75} />
                ) : (
                  <Wrench className="h-4 w-4" strokeWidth={1.5} />
                )}
              </Button>
              <Button
                variant={isCompared ? 'secondary' : 'outline'}
                size="sm"
                onClick={handleToggleCompare}
                title="Додати до порівняння"
                aria-label="Додати до порівняння"
                className="w-8 px-0"
              >
                <Scale className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
