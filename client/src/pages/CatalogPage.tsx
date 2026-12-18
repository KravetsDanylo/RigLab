import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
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
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-[var(--text-primary)]">Фільтри</h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--accent-text)] transition-colors duration-150 hover:bg-[var(--accent-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
            Скинути
          </button>
        )}
      </div>

      {/* Availability */}
      <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] select-none cursor-pointer">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) =>
            updateParams((next) => {
              if (e.target.checked) next.set('inStock', 'true');
              else next.delete('inStock');
            })
          }
          className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent)]"
        />
        <span>Лише в наявності</span>
      </label>

      {/* Price Range */}
      <div className="border-t border-[var(--border-hairline)] pt-4">
        <p className="mb-2 text-xs leading-4 font-medium text-[var(--text-secondary)]">Ціна (₴)</p>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min={0}
            aria-label="Мінімальна ціна"
            placeholder={facets ? String(facets.priceRange.min) : 'Від'}
            value={minPriceInput}
            onChange={(e) => setMinPriceInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyPriceRange();
            }}
            className="font-mono tabular-nums"
          />
          <Input
            type="number"
            min={0}
            aria-label="Максимальна ціна"
            placeholder={facets ? String(facets.priceRange.max) : 'До'}
            value={maxPriceInput}
            onChange={(e) => setMaxPriceInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyPriceRange();
            }}
            className="font-mono tabular-nums"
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
            <div className="border-t border-[var(--border-hairline)] pt-4">
              <p className="mb-2 text-xs leading-4 font-medium text-[var(--text-secondary)]">
                Виробник
              </p>
              <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
                {facets.brands.map((brand) => (
                  <label
                    key={brand}
                    className="flex items-center gap-2 text-sm text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)] select-none cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedBrands.includes(brand)}
                      onChange={() => handleToggleBrand(brand)}
                      className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent)]"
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
              <div key={specKey} className="border-t border-[var(--border-hairline)] pt-4">
                <p className="mb-2 text-xs leading-4 font-medium text-[var(--text-secondary)]">
                  {SPEC_FILTER_LABELS_UK[specKey] ?? specKey}
                </p>
                <div className="flex flex-wrap gap-2">
                  {values.map((val) => {
                    const strVal = String(val);
                    const isChecked = selectedSet.has(strVal);
                    return (
                      <button
                        key={strVal}
                        type="button"
                        onClick={() => handleSelectSpecOption(specKey, strVal)}
                        className={`rounded-md border px-2 py-1 font-mono text-xs leading-4 font-medium tabular-nums transition-colors duration-150 ease-[var(--ease-riglab)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer ${
                          isChecked
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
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
        <div className="border-t border-[var(--border-hairline)] pt-4 text-xs leading-5 text-[var(--text-muted)]">
          Оберіть конкретну категорію вище, щоб відкрити технічні фільтри (сокет, тип DDR, VRAM,
          форм-фактор, потужність БЖ).
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header & Category Tabs */}
      <div>
        <div className="inline-flex items-center gap-2 text-xs leading-4 text-[var(--text-secondary)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
          <span className="font-mono tabular-nums">
            Каталог RigLab · {activeCategory ? CATEGORY_LABELS_UK[activeCategory] : '8 категорій'}
          </span>
        </div>
        <h1 className="mt-2 text-2xl leading-tight font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
          {activeCategory ? CATEGORY_LABELS_UK[activeCategory] : 'Каталог комплектуючих'}
        </h1>
        <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
          Пошук, фільтрація за технічними характеристиками та швидке додавання у конфігуратор ПК
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleSelectCategory(undefined)}
            className={`inline-flex h-8 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors duration-150 ease-[var(--ease-riglab)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer ${
              !activeCategory
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
            }`}
          >
            Усі категорії
          </button>
          {CATEGORY_SLUGS.map((slug) => (
            <button
              key={slug}
              type="button"
              onClick={() => handleSelectCategory(slug)}
              className={`inline-flex h-8 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors duration-150 ease-[var(--ease-riglab)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer ${
                activeCategory === slug
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              <CategoryIcon slug={slug} className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              {CATEGORY_LABELS_UK[slug]}
            </button>
          ))}
        </div>
      </div>

      {/* Search & Sort Toolbar */}
      <Card padding="sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Пошук за назвою, брендом або SKU"
              aria-label="Пошук товарів у каталозі"
              leftIcon={<Search className="h-4 w-4" strokeWidth={1.5} />}
            />
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant={mobileFiltersOpen ? 'secondary' : 'outline'}
              className="shrink-0 lg:hidden"
              aria-expanded={mobileFiltersOpen}
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              leftIcon={<SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} />}
            >
              Фільтри
            </Button>

            <div className="min-w-0 flex-1 sm:w-52 sm:flex-none">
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

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3 text-xs leading-4 text-[var(--text-secondary)]">
          <span>
            Знайдено товарів:{' '}
            <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
              {meta.total}
            </span>
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium text-[var(--accent-text)] transition-colors duration-150 hover:bg-[var(--accent-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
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
          <Card className="sticky top-20">{filterPanelContent}</Card>
        </aside>

        <div className="min-w-0 flex-1 space-y-6">
          {error ? (
            <Card className="border-[var(--danger-border)] bg-[var(--danger-soft)]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-[var(--danger)]">
                  <AlertCircle className="h-5 w-5 shrink-0" strokeWidth={1.5} />
                  <p className="text-sm font-medium">{error}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void loadProducts()}
                  leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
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
              icon={<PackageSearch className="h-5 w-5" strokeWidth={1.5} />}
              title="Товарів за вашим запитом не знайдено"
              description="Спробуйте змінити параметри пошуку, розширити діапазон цін або скинути технічні фільтри."
              action={
                <Button
                  onClick={resetAllFilters}
                  leftIcon={<RotateCcw className="h-4 w-4" strokeWidth={1.5} />}
                >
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
                <nav
                  aria-label="Навігація сторінками"
                  className="flex flex-wrap items-center justify-center gap-2 pt-2"
                >
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() =>
                      updateParams((next) => next.set('page', String(page - 1)), false)
                    }
                    leftIcon={<ChevronLeft className="h-4 w-4" strokeWidth={1.5} />}
                  >
                    Назад
                  </Button>
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    {Array.from({ length: meta.totalPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        type="button"
                        aria-current={p === page ? 'page' : undefined}
                        onClick={() => updateParams((next) => next.set('page', String(p)), false)}
                        className={`h-8 min-w-8 rounded-lg border px-2 font-mono text-xs font-medium tabular-nums transition-colors duration-150 ease-[var(--ease-riglab)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer ${
                          p === page
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                            : 'border-transparent text-[var(--text-secondary)] hover:border-[var(--border-hairline)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]'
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
                    rightIcon={<ChevronRight className="h-4 w-4" strokeWidth={1.5} />}
                  >
                    Далі
                  </Button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
