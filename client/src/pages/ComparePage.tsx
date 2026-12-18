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
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Порівняння комплектуючих
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Порівнюйте до {MAX_COMPARE_ITEMS} моделей однієї категорії з автоматичним підсвічуванням
            найкращих показників
          </p>
        </div>
        <EmptyState
          icon={<Scale className="h-7 w-7" />}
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Порівняння товарів
            </h1>
            {activeCategory && (
              <Badge tone="indigo">
                {CATEGORY_LABELS_UK[activeCategory]} ({items.length}/{MAX_COMPARE_ITEMS})
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Найкращі числові показники в кожному рядку автоматично виділені зеленим кольором
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyDiffs}
              onChange={(e) => setOnlyDiffs(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Лише відмінності
          </label>

          {activeCategory && items.length < MAX_COMPARE_ITEMS && (
            <Link to={`/catalog?category=${activeCategory}`}>
              <Button variant="outline" size="sm" leftIcon={<Plus className="h-4 w-4" />}>
                Додати ще
              </Button>
            </Link>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={clearCompare}
            leftIcon={<Trash2 className="h-4 w-4" />}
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
              <tr className="border-b border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60">
                <th className="w-52 p-4 align-bottom text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  Характеристика
                </th>
                {items.map((product) => (
                  <th key={product.id} className="w-60 p-4 align-top">
                    <div className="relative space-y-2.5">
                      <button
                        type="button"
                        onClick={() => removeProduct(product.id)}
                        aria-label={`Прибрати ${product.name}`}
                        className="absolute top-0 right-0 rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-100 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>

                      <Link
                        to={`/product/${product.id}`}
                        className="block aspect-4/3 overflow-hidden rounded-xl bg-slate-100 p-2 dark:bg-slate-800/50"
                      >
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="h-full w-full object-contain"
                        />
                      </Link>

                      <Link
                        to={`/product/${product.id}`}
                        className="block line-clamp-2 text-sm font-bold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                      >
                        {product.name}
                      </Link>

                      <div className="flex flex-wrap gap-1">
                        {getKeySpecBadges(product)
                          .slice(0, 2)
                          .map((b) => (
                            <SpecBadge key={b} label={b} />
                          ))}
                      </div>

                      <StatusBadge kind="stock" stock={product.stock} />

                      <Button
                        size="sm"
                        className="w-full"
                        disabled={product.stock <= 0}
                        leftIcon={<ShoppingCart className="h-3.5 w-3.5" />}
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
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {visibleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={items.length + 1}
                    className="p-8 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    Усі параметри обраних товарів однакові. Вимкніть режим «Лише відмінності», щоб
                    побачити повну таблицю.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => (
                  <tr
                    key={row.key}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                  >
                    <th className="p-4 font-medium text-slate-600 dark:text-slate-400">
                      {row.label}
                    </th>
                    {row.cells.map((cell, idx) => {
                      const product = items[idx]!;
                      return (
                        <td
                          key={cell.productId}
                          className={`p-4 font-semibold ${
                            cell.isBest
                              ? 'bg-emerald-50/80 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            {row.key === 'price' ? (
                              <PriceDisplay
                                amount={product.price}
                                size="md"
                                className={
                                  cell.isBest ? 'text-emerald-700 dark:text-emerald-300' : ''
                                }
                              />
                            ) : row.key === 'rating' ? (
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                {cell.display}
                              </span>
                            ) : (
                              <span>{cell.display}</span>
                            )}
                            {cell.isBest && (
                              <Check
                                className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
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
          <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">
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
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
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
