import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Filter,
  PackageSearch,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS_UK,
  CATEGORY_SLUGS,
  type ApiMeta,
  type CategoryFiltersDto,
  type CategorySlug,
  type ProductDto,
} from '@riglab/shared';
import { CategoryIcon, EmptyState, ProductCard } from '../components/common';
import { Button, Card, Input, ProductCardSkeleton, Select } from '../components/ui';
import { catalogApi, type CatalogQueryParams } from '../services/api';
import { SPEC_FILTER_LABELS_UK, formatSpecFilterOption } from '../utils/formatters';

type SortOption = NonNullable<CatalogQueryParams['sort']>;

function isValidCategory(val: string | null): val is CategorySlug {
  return Boolean(val && (CATEGORY_SLUGS as readonly string[]).includes(val));
}

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeCategory = isValidCategory(searchParams.get('category'))
    ? (searchParams.get('category') as CategorySlug)
    : undefined;
  const searchQuery = searchParams.get('search') ?? '';
  const selectedBrands = useMemo(
    () => (searchParams.get('brand') ?? '').split(',').filter(Boolean),
    [searchParams],
  );
  const minPriceParam = searchParams.get('minPrice') ?? '';
  const maxPriceParam = searchParams.get('maxPrice') ?? '';
  const inStockOnly = searchParams.get('inStock') === 'true';
  const sort = (searchParams.get('sort') as SortOption | null) ?? 'popular';
  const page = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1);

  // Extract dynamic spec.* query parameters
  const activeSpecs = useMemo(() => {
    const result: Record<string, string> = {};
    for (const [k, v] of searchParams.entries()) {
      if (k.startsWith('spec.') && v.trim().length > 0) {
        result[k.slice(5)] = v;
      }
    }
    return result;
  }, [searchParams]);

  // Local controlled inputs for debounced search & price range
  const [searchInput, setSearchInput] = useState(searchQuery);
  const [minPriceInput, setMinPriceInput] = useState(minPriceParam);
  const [maxPriceInput, setMaxPriceInput] = useState(maxPriceParam);

  useEffect(() => {
    setSearchInput(searchQuery);
  }, [searchQuery]);
  useEffect(() => {
    setMinPriceInput(minPriceParam);
  }, [minPriceParam]);
  useEffect(() => {
    setMaxPriceInput(maxPriceParam);
  }, [maxPriceParam]);

  const [products, setProducts] = useState<ProductDto[]>([]);
  const [meta, setMeta] = useState<ApiMeta>({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [facets, setFacets] = useState<CategoryFiltersDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const updateParams = useCallback(
    (mutator: (next: URLSearchParams) => void, resetPage = true) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        mutator(next);
        if (resetPage) {
          next.delete('page');
        }
        return next;
      });
    },
    [setSearchParams],
  );

  // Debounce search text
  useEffect(() => {
    if (searchInput === searchQuery) return;
    const timer = setTimeout(() => {
      updateParams((next) => {
        if (searchInput.trim().length > 0) {
          next.set('search', searchInput.trim());
        } else {
          next.delete('search');
        }
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, searchQuery, updateParams]);

  // Fetch category-specific dynamic filter options
  useEffect(() => {
    if (!activeCategory) {
      setFacets(null);
      return;
    }
    let active = true;
    catalogApi
      .getCategoryFilters(activeCategory)
      .then((res) => {
        if (active) setFacets(res.data);
      })
      .catch(() => {
        if (active) setFacets(null);
      });
    return () => {
      active = false;
    };
  }, [activeCategory]);

  // Fetch products
  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await catalogApi.getProducts({
        category: activeCategory,
        search: searchQuery || undefined,
        brand: selectedBrands.length > 0 ? selectedBrands.join(',') : undefined,
        minPrice: minPriceParam ? Number(minPriceParam) : undefined,
        maxPrice: maxPriceParam ? Number(maxPriceParam) : undefined,
        inStock: inStockOnly,
        sort,
        page,
        limit: 12,
        specs: activeSpecs,
      });
      setProducts(res.data);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не вдалося завантажити товари');
    } finally {
      setLoading(false);
    }
  }, [
    activeCategory,
    searchQuery,
    selectedBrands,
    minPriceParam,
    maxPriceParam,
    inStockOnly,
    sort,
    page,
    activeSpecs,
  ]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const handleSelectCategory = (slug?: CategorySlug) => {
    updateParams((next) => {
      // Clear category-specific spec.* & brand filters when switching category
      for (const key of Array.from(next.keys())) {
        if (key.startsWith('spec.') || key === 'brand') {
          next.delete(key);
        }
      }
      if (slug) {
        next.set('category', slug);
      } else {
        next.delete('category');
      }
    });
  };

  const handleToggleBrand = (brand: string) => {
    updateParams((next) => {
      const set = new Set(selectedBrands);
      if (set.has(brand)) set.delete(brand);
      else set.add(brand);
      const list = Array.from(set);
      if (list.length > 0) next.set('brand', list.join(','));
      else next.delete('brand');
    });
  };

  const handleSelectSpecOption = (specKey: string, optionValue: string) => {
    updateParams((next) => {
      const paramKey = `spec.${specKey}`;
      const current = (next.get(paramKey) ?? '').split(',').filter(Boolean);
      const set = new Set(current);
      if (set.has(optionValue)) set.delete(optionValue);
      else set.add(optionValue);
      const list = Array.from(set);
      if (list.length > 0) next.set(paramKey, list.join(','));
      else next.delete(paramKey);
    });
  };

  const applyPriceRange = () => {
    const parseNonNegativeInt = (raw: string): number | null => {
      const trimmed = raw.trim();
      if (!trimmed) return null;
      const num = Number(trimmed);
      if (!Number.isFinite(num)) return null;
      return Math.max(0, Math.round(num));
    };

    const parsedMin = parseNonNegativeInt(minPriceInput);
    const parsedMax = parseNonNegativeInt(maxPriceInput);

    let finalMin = parsedMin;
    let finalMax = parsedMax;
    if (finalMin !== null && finalMax !== null && finalMin > finalMax) {
      [finalMin, finalMax] = [finalMax, finalMin];
    }

    setMinPriceInput(finalMin !== null ? String(finalMin) : '');
    setMaxPriceInput(finalMax !== null ? String(finalMax) : '');

    updateParams((next) => {
      if (finalMin !== null) next.set('minPrice', String(finalMin));
      else next.delete('minPrice');
      if (finalMax !== null) next.set('maxPrice', String(finalMax));
      else next.delete('maxPrice');
    });
  };

  const resetAllFilters = () => {
    setSearchInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setSearchParams(activeCategory ? { category: activeCategory } : {});
  };

  const hasActiveFilters =
    Boolean(searchQuery) ||
    selectedBrands.length > 0 ||
    Boolean(minPriceParam) ||
    Boolean(maxPriceParam) ||
    inStockOnly ||
    Object.keys(activeSpecs).length > 0;

  const filterPanelContent = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Filter className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          Фільтри
        </h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Скинути
          </button>
        )}
      </div>

      {/* Availability */}
      <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) =>
            updateParams((next) => {
              if (e.target.checked) next.set('inStock', 'true');
              else next.delete('inStock');
            })
          }
          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
        />
        Лише в наявності
      </label>

      {/* Price Range */}
      <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
        <p className="mb-2.5 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
          Ціна (₴)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min={0}
            placeholder={facets ? String(facets.priceRange.min) : 'Від'}
            value={minPriceInput}
            onChange={(e) => setMinPriceInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyPriceRange();
            }}
          />
          <Input
            type="number"
            min={0}
            placeholder={facets ? String(facets.priceRange.max) : 'До'}
            value={maxPriceInput}
            onChange={(e) => setMaxPriceInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyPriceRange();
            }}
          />
        </div>
        <Button size="sm" variant="outline" className="mt-2 w-full" onClick={applyPriceRange}>
          Застосувати ціну
        </Button>
      </div>

      {/* Category-specific Brands & Technical Spec Filters */}
      {facets ? (
        <>
          {facets.brands.length > 0 && (
            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <p className="mb-2.5 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                Виробник
              </p>
              <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
                {facets.brands.map((brand) => (
                  <label
                    key={brand}
                    className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedBrands.includes(brand)}
                      onChange={() => handleToggleBrand(brand)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>{brand}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {Object.entries(facets.specOptions).map(([specKey, values]) => {
            if (values.length === 0) return null;
            const selectedSet = new Set((activeSpecs[specKey] ?? '').split(',').filter(Boolean));
            return (
              <div key={specKey} className="border-t border-slate-200 pt-4 dark:border-slate-800">
                <p className="mb-2.5 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  {SPEC_FILTER_LABELS_UK[specKey] ?? specKey}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {values.map((val) => {
                    const strVal = String(val);
                    const isChecked = selectedSet.has(strVal);
                    return (
                      <button
                        key={strVal}
                        type="button"
                        onClick={() => handleSelectSpecOption(specKey, strVal)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                          isChecked
                            ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {formatSpecFilterOption(specKey, val)}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </>
      ) : (
        <div className="border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          Оберіть конкретну категорію вище, щоб відкрити технічні фільтри (сокет, тип DDR, VRAM,
          форм-фактор, потужність БЖ).
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header & Category Pills */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          {activeCategory ? CATEGORY_LABELS_UK[activeCategory] : 'Каталог комплектуючих'}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Пошук, фільтрація за технічними характеристиками та швидке додавання у конфігуратор ПК
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleSelectCategory(undefined)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
              !activeCategory
                ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs dark:border-indigo-500 dark:bg-indigo-500'
                : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Усі категорії
          </button>
          {CATEGORY_SLUGS.map((slug) => (
            <button
              key={slug}
              type="button"
              onClick={() => handleSelectCategory(slug)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                activeCategory === slug
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs dark:border-indigo-500 dark:bg-indigo-500'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <CategoryIcon slug={slug} className="h-4 w-4" />
              {CATEGORY_LABELS_UK[slug]}
            </button>
          ))}
        </div>
      </div>

      {/* Search & Sort Toolbar */}
      <Card padding="sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Пошук за назвою, брендом або SKU (напр. Ryzen, RTX 4070, DDR5)..."
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="lg:hidden"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              leftIcon={<SlidersHorizontal className="h-4 w-4" />}
            >
              Фільтри
            </Button>

            <div className="w-full sm:w-52">
              <Select
                aria-label="Сортування товарів"
                value={sort}
                onChange={(e) =>
                  updateParams((next) => {
                    next.set('sort', e.target.value);
                  })
                }
              >
                <option value="popular">За популярністю</option>
                <option value="price_asc">Від дешевших</option>
                <option value="price_desc">Від дорожчих</option>
                <option value="performance">За продуктивністю</option>
                <option value="newest">Спочатку нові</option>
              </Select>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Знайдено товарів:{' '}
            <strong className="text-slate-900 tabular-nums dark:text-slate-100">{meta.total}</strong>
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Очистити всі фільтри
            </button>
          )}
        </div>
      </Card>

      {/* Mobile Collapsible Filter Panel */}
      {mobileFiltersOpen && (
        <Card className="lg:hidden">{filterPanelContent}</Card>
      )}

      {/* Main Content Grid */}
      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="hidden w-72 shrink-0 lg:block">
          <Card className="sticky top-22">{filterPanelContent}</Card>
        </aside>

        <div className="min-w-0 flex-1 space-y-6">
          {error ? (
            <Card className="border-rose-200 bg-rose-50 dark:border-rose-900/60 dark:bg-rose-950/30">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-rose-800 dark:text-rose-200">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <p className="text-sm font-medium">{error}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void loadProducts()}
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                >
                  Спробувати ще раз
                </Button>
              </div>
            </Card>
          ) : loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon={<PackageSearch className="h-7 w-7" />}
              title="Товарів за вашим запитом не знайдено"
              description="Спробуйте змінити параметри пошуку, розширити діапазон цін або скинути технічні фільтри."
              action={
                <Button onClick={resetAllFilters} leftIcon={<RotateCcw className="h-4 w-4" />}>
                  Скинути фільтри
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {meta.totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() =>
                      updateParams((next) => next.set('page', String(page - 1)), false)
                    }
                    leftIcon={<ChevronLeft className="h-4 w-4" />}
                  >
                    Назад
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: meta.totalPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => updateParams((next) => next.set('page', String(p)), false)}
                        className={`h-8 w-8 rounded-lg text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                          p === page
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-700 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= meta.totalPages}
                    onClick={() =>
                      updateParams((next) => next.set('page', String(page + 1)), false)
                    }
                    rightIcon={<ChevronRight className="h-4 w-4" />}
                  >
                    Далі
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
