import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Plus, Scale, ShoppingCart, Star, Trash2, X } from 'lucide-react';
import { CATEGORY_LABELS_UK, MAX_COMPARE_ITEMS, type ProductDto } from '@riglab/shared';
import {
  EmptyState,
  PriceDisplay,
  ProductCard,
  SpecBadge,
  StatusBadge,
} from '../components/common';
import { Badge, Button, Card } from '../components/ui';
import { catalogApi } from '../services/api';
import { useCartStore } from '../store/cartStore';
import { useCompareStore } from '../store/compareStore';
import { useToastStore } from '../store/toastStore';
import { getKeySpecBadges, getStructuredSpecRows, type SpecRow } from '../utils/formatters';

interface ComparisonRow {
  key: string;
  label: string;
  cells: {
    productId: string;
    display: string;
    isBest: boolean;
  }[];
  hasDifferences: boolean;
}

export function ComparePage() {
  const { items, removeProduct, clearCompare, toggleProduct } = useCompareStore();
  const addItem = useCartStore((s) => s.addItem);
  const pushToast = useToastStore((s) => s.push);
  const [onlyDiffs, setOnlyDiffs] = useState(false);
  const [suggestions, setSuggestions] = useState<ProductDto[]>([]);

  const activeCategory = items[0]?.categorySlug ?? null;

  // Load quick-add suggestions from the same category when fewer than 4 items are compared
  useEffect(() => {
    if (!activeCategory || items.length >= MAX_COMPARE_ITEMS) {
      setSuggestions([]);
      return;
    }
    let active = true;
    catalogApi
      .getProducts({ category: activeCategory, sort: 'popular', limit: 8 })
      .then((res) => {
        if (!active) return;
        const comparedIds = new Set(items.map((i) => i.id));
        setSuggestions(res.data.filter((p) => !comparedIds.has(p.id)).slice(0, 4));
      })
      .catch(() => {
        if (active) setSuggestions([]);
      });
    return () => {
      active = false;
    };
  }, [activeCategory, items]);

  const rows = useMemo<ComparisonRow[]>(() => {
    if (items.length === 0) return [];

    // Collect ordered union of all spec keys across compared items + Rating + Price
    const rowsByProduct = items.map((product) => {
      const baseSpecs = getStructuredSpecRows(product);
      const extended: SpecRow[] = [
        {
          key: 'price',
          label: 'Ціна',
          value: '',
          numericValue: product.price,
          higherIsBetter: false,
        },
        {
          key: 'rating',
          label: 'Рейтинг покупців',
          value: `${product.rating.toFixed(1)} / 5`,
          numericValue: product.rating,
          higherIsBetter: true,
        },
        ...baseSpecs,
      ];
      return new Map(extended.map((r) => [r.key, r]));
    });

    const orderedKeys: { key: string; label: string; higherIsBetter?: boolean }[] = [];
    const seen = new Set<string>();
    for (const map of rowsByProduct) {
      for (const row of map.values()) {
        if (!seen.has(row.key)) {
          seen.add(row.key);
          orderedKeys.push({
            key: row.key,
            label: row.label,
            higherIsBetter: row.higherIsBetter,
          });
        }
      }
    }

    return orderedKeys.map(({ key, label, higherIsBetter }) => {
      const numericValues = rowsByProduct
        .map((m) => m.get(key)?.numericValue)
        .filter((v): v is number => typeof v === 'number');

      const hasNumericSpread =
        numericValues.length >= 2 && new Set(numericValues).size > 1 && higherIsBetter !== undefined;

      const bestVal = hasNumericSpread
        ? higherIsBetter
          ? Math.max(...numericValues)
          : Math.min(...numericValues)
        : null;

      const cells = items.map((product, idx) => {
        const entry = rowsByProduct[idx]?.get(key);
        const isBest =
          bestVal !== null && entry?.numericValue !== undefined && entry.numericValue === bestVal;
        return {
          productId: product.id,
          display: entry?.value ?? '—',
          isBest,
        };
      });

      const distinctValues = new Set(
        cells.map((c, idx) =>
          key === 'price' ? String(items[idx]?.price ?? '') : c.display,
        ),
      );

      return {
        key,
        label,
        cells,
        hasDifferences: distinctValues.size > 1,
      };
    });
  }, [items]);

  const visibleRows = onlyDiffs ? rows.filter((r) => r.hasDifferences) : rows;

  if (items.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <div className="inline-flex items-center gap-2 text-xs leading-4 text-[var(--text-secondary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
            <span className="font-mono tabular-nums">
              Порівняння RigLab · До {MAX_COMPARE_ITEMS} моделей
            </span>
          </div>
          <h1 className="mt-2 text-2xl leading-tight font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
            Порівняння комплектуючих
          </h1>
          <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
            Порівнюйте до {MAX_COMPARE_ITEMS} моделей однієї категорії з автоматичним підсвічуванням
            найкращих показників
          </p>
        </div>
        <EmptyState
          icon={<Scale className="h-5 w-5" strokeWidth={1.5} />}
          title="Список порівняння порожній"
          description="Натисніть іконку терезів на будь-якій картці товару в каталозі, щоб порівняти технічні характеристики поруч."
          action={
            <Link to="/catalog">
              <Button>Перейти в каталог</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 text-xs leading-4 text-[var(--text-secondary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
            <span className="font-mono tabular-nums">
              Порівняння RigLab
              {activeCategory ? ` · ${CATEGORY_LABELS_UK[activeCategory]}` : ''} · {items.length} /{' '}
              {MAX_COMPARE_ITEMS}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl leading-tight font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
              Порівняння комплектуючих
            </h1>
            {activeCategory && (
              <Badge tone="indigo">
                <span className="font-mono tabular-nums">
                  {CATEGORY_LABELS_UK[activeCategory]} ({items.length}/{MAX_COMPARE_ITEMS})
                </span>
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
            Найкращі числові показники в кожному рядку автоматично виділені зеленим кольором
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex h-8 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] select-none cursor-pointer">
            <input
              type="checkbox"
              checked={onlyDiffs}
              onChange={(e) => setOnlyDiffs(e.target.checked)}
              className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent)]"
            />
            <span>Лише відмінності</span>
          </label>

          {activeCategory && items.length < MAX_COMPARE_ITEMS && (
            <Link to={`/catalog?category=${activeCategory}`}>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" strokeWidth={1.5} />}
              >
                Додати ще
              </Button>
            </Link>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={clearCompare}
            leftIcon={<Trash2 className="h-4 w-4" strokeWidth={1.5} />}
            className="text-[var(--text-muted)] hover:text-[var(--danger)]"
          >
            Очистити
          </Button>
        </div>
      </div>

      {/* Comparison Table */}
      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-page)]">
                <th className="sticky left-0 z-10 w-44 min-w-44 border-r border-[var(--border-hairline)] bg-[var(--bg-page)] p-4 align-bottom sm:w-52 sm:min-w-52">
                  <div className="space-y-1">
                    <div className="text-xs leading-4 font-medium text-[var(--text-secondary)]">
                      Характеристика
                    </div>
                    <div className="font-mono text-xs leading-4 font-normal tabular-nums text-[var(--text-muted)]">
                      Показано {visibleRows.length} з {rows.length}
                    </div>
                  </div>
                </th>
                {items.map((product) => (
                  <th
                    key={product.id}
                    className="h-px w-60 min-w-56 border-r border-[var(--border-hairline)] p-4 align-top font-normal last:border-r-0"
                  >
                    <div className="flex h-full flex-col gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-mono text-xs leading-4 text-[var(--text-muted)]">
                          {product.brand}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeProduct(product.id)}
                          aria-label={`Прибрати ${product.name}`}
                          title="Прибрати з порівняння"
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer"
                        >
                          <X className="h-4 w-4" strokeWidth={1.5} />
                        </button>
                      </div>

                      <Link
                        to={`/product/${product.id}`}
                        className="block aspect-4/3 overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-studio)] p-3"
                      >
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="h-full w-full object-contain mix-blend-multiply"
                        />
                      </Link>

                      <Link
                        to={`/product/${product.id}`}
                        className="block min-h-10 line-clamp-2 text-sm leading-5 font-medium text-[var(--text-primary)] transition-colors duration-150 hover:text-[var(--accent-text)]"
                      >
                        {product.name}
                      </Link>

                      <div className="flex flex-wrap gap-1.5">
                        {getKeySpecBadges(product)
                          .slice(0, 2)
                          .map((b) => (
                            <SpecBadge key={b} label={b} />
                          ))}
                      </div>

                      <div className="mt-auto space-y-3 pt-1">
                        <div>
                          <StatusBadge kind="stock" stock={product.stock} />
                        </div>

                        <Button
                          size="sm"
                          className="w-full"
                          disabled={product.stock <= 0}
                          leftIcon={<ShoppingCart className="h-4 w-4" strokeWidth={1.5} />}
                          onClick={() => {
                            const res = addItem(product, 1);
                            pushToast(
                              res.added
                                ? `«${product.name}» додано в кошик`
                                : (res.reason ?? 'Немає в наявності'),
                              res.added ? 'success' : 'warning',
                            );
                          }}
                        >
                          У кошик
                        </Button>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {visibleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={items.length + 1}
                    className="p-8 text-center text-sm text-[var(--text-secondary)]"
                  >
                    Усі параметри обраних товарів однакові. Вимкніть режим «Лише відмінності», щоб
                    побачити повну таблицю.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => (
                  <tr
                    key={row.key}
                    className="group transition-colors duration-150 hover:bg-[var(--bg-page)]/80"
                  >
                    <th className="sticky left-0 z-10 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 font-normal text-[var(--text-secondary)] transition-colors duration-150 group-hover:bg-[var(--bg-page)]">
                      {row.label}
                    </th>
                    {row.cells.map((cell, idx) => {
                      const product = items[idx]!;
                      return (
                        <td
                          key={cell.productId}
                          className={`border-r border-[var(--border-hairline)] px-4 py-3 tabular-nums last:border-r-0 ${
                            cell.isBest
                              ? 'bg-[var(--positive-soft)] font-medium text-[var(--positive)]'
                              : 'font-normal text-[var(--text-primary)]'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {row.key === 'price' ? (
                              <PriceDisplay
                                amount={product.price}
                                size="md"
                                className={cell.isBest ? 'text-[var(--positive)]' : ''}
                              />
                            ) : row.key === 'rating' ? (
                              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium tabular-nums sm:text-sm">
                                <Star
                                  className="h-4 w-4 fill-amber-500 text-amber-500"
                                  strokeWidth={1.5}
                                />
                                {cell.display}
                              </span>
                            ) : (
                              <span
                                className={
                                  row.key === 'sku' || row.key === 'performanceScore'
                                    ? 'font-mono text-xs sm:text-sm'
                                    : ''
                                }
                              >
                                {cell.display}
                              </span>
                            )}
                            {cell.isBest && (
                              <Check
                                className="h-4 w-4 shrink-0 text-[var(--positive)]"
                                strokeWidth={1.75}
                                aria-label="Кращий показник"
                              />
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Quick-add Suggestions from the Same Category */}
      {suggestions.length > 0 && activeCategory && (
        <section>
          <h2 className="mb-4 text-xl leading-7 font-medium tracking-[-0.01em] text-[var(--text-primary)]">
            Додати до порівняння з категорії «{CATEGORY_LABELS_UK[activeCategory]}»
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {suggestions.map((candidate) => (
              <ProductCard
                key={candidate.id}
                product={candidate}
                compact
                customAction={
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    leftIcon={<Plus className="h-4 w-4" strokeWidth={1.5} />}
                    onClick={() => {
                      const res = toggleProduct(candidate);
                      pushToast(res.message, res.status === 'limit_reached' ? 'warning' : 'info');
                    }}
                  >
                    Додати до порівняння
                  </Button>
                }
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
