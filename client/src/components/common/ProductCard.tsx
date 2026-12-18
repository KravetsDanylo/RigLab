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
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/60">
      <Link
        to={`/product/${product.id}`}
        className={`relative block overflow-hidden bg-slate-50 dark:bg-slate-800/40 ${
          compact ? 'aspect-4/3 p-3' : 'aspect-square p-4'
        }`}
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          className="h-full w-full rounded-xl object-contain transition-transform duration-300 group-hover:scale-103"
        />
        <div className="absolute top-3 left-3">
          <StatusBadge kind="stock" stock={product.stock} />
        </div>
        <div className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold text-slate-800 shadow-xs backdrop-blur-xs dark:bg-slate-900/90 dark:text-slate-100">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          <span className="tabular-nums">{product.rating.toFixed(1)}</span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-medium">{product.brand}</span>
          <span className="font-mono text-[11px]">{product.sku}</span>
        </div>

        <Link
          to={`/product/${product.id}`}
          className="mt-1 line-clamp-2 text-sm font-semibold text-slate-900 transition-colors hover:text-indigo-600 dark:text-slate-100 dark:hover:text-indigo-400"
        >
          {product.name}
        </Link>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {specBadges.map((label) => (
            <SpecBadge key={label} label={label} />
          ))}
        </div>

        {compatibilityNote && <div className="mt-2.5">{compatibilityNote}</div>}

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between gap-2">
            <PriceDisplay amount={product.price} size="lg" />
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Індекс: {product.performanceScore}/100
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
                leftIcon={<ShoppingCart className="h-3.5 w-3.5" />}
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
                className="px-2.5"
              >
                {isInBuild ? <Check className="h-3.5 w-3.5" /> : <Wrench className="h-3.5 w-3.5" />}
              </Button>
              <Button
                variant={isCompared ? 'secondary' : 'outline'}
                size="sm"
                onClick={handleToggleCompare}
                title="Додати до порівняння"
                aria-label="Додати до порівняння"
                className="px-2.5"
              >
                <Scale className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
