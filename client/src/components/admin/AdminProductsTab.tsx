import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Boxes,
  Check,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS_UK,
  CATEGORY_SLUGS,
  type CategorySlug,
  type ProductDto,
} from '@riglab/shared';
import { adminApi } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import { formatUah } from '../../utils/formatters';
import { EmptyState } from '../common/EmptyState';
import { StatusBadge } from '../common/StatusBadge';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Skeleton } from '../ui/Skeleton';
import { ProductFormModal } from './ProductFormModal';

export function AdminProductsTab() {
  const token = useAuthStore((s) => s.token);
  const pushToast = useToastStore((s) => s.push);

  const [products, setProducts] = useState<ProductDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<CategorySlug | ''>('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductDto | null>(null);

  // Quick inline edit state for price/stock
  const [quickEditId, setQuickEditId] = useState<string | null>(null);
  const [quickPrice, setQuickPrice] = useState('');
  const [quickStock, setQuickStock] = useState('');
  const [savingQuick, setSavingQuick] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(t);
  }, [search]);

  const fetchProducts = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.listProducts(token, {
        category: categoryFilter || undefined,
        search: debouncedSearch || undefined,
      });
      setProducts(res.data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Не вдалося завантажити товари';
      setError(msg);
      pushToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, categoryFilter, debouncedSearch, pushToast]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const startQuickEdit = (p: ProductDto) => {
    setQuickEditId(p.id);
    setQuickPrice(String(p.price));
    setQuickStock(String(p.stock));
  };

  const handleQuickSave = async (product: ProductDto) => {
    if (!token) return;
    const parsedPrice = Number(quickPrice.trim());
    const parsedStock = Number(quickStock.trim());

    if (
      quickPrice.trim().length === 0 ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 1 ||
      quickStock.trim().length === 0 ||
      !Number.isFinite(parsedStock) ||
      parsedStock < 0
    ) {
      pushToast('Вкажіть коректну ціну (від 1 ₴) та залишок (від 0 шт.)', 'warning');
      return;
    }

    setSavingQuick(true);
    try {
      const res = await adminApi.updateProduct(
        product.id,
        {
          price: Math.round(parsedPrice),
          stock: Math.round(parsedStock),
        },
        token,
      );
      setProducts((prev) => prev.map((item) => (item.id === product.id ? res.data : item)));
      setQuickEditId(null);
      pushToast(`Оновлено ціну/залишок для «${product.name}»`, 'success');
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Не вдалося оновити товар', 'error');
    } finally {
      setSavingQuick(false);
    }
  };

  const handleDelete = async (product: ProductDto) => {
    if (!token) return;
    const confirmed = window.confirm(
      `Видалити або деактивувати товар «${product.name}» (${product.sku})?`,
    );
    if (!confirmed) return;

    try {
      const res = await adminApi.deleteProduct(product.id, token);
      if (res.data.softDeleted) {
        setProducts((prev) =>
          prev.map((item) => (item.id === product.id ? { ...item, isActive: false } : item)),
        );
        pushToast(
          `Товар «${product.name}» приховано з каталогу (присутній у замовленнях або збірках)`,
          'info',
        );
      } else {
        setProducts((prev) => prev.filter((item) => item.id !== product.id));
        pushToast(`Товар «${product.name}» видалено`, 'info');
      }
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Не вдалося видалити товар', 'error');
    }
  };

  const hasFilters = Boolean(categoryFilter || debouncedSearch);

  return (
    <div className="space-y-4">
      {/* Filter toolbar */}
      <Card
        padding="sm"
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Пошук за назвою, брендом або SKU"
              leftIcon={<Search className="h-4 w-4" strokeWidth={1.5} />}
              aria-label="Пошук товару в адмін-панелі"
            />
          </div>
          <div className="w-full sm:w-52">
            <Select
              aria-label="Фільтр за категорією"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as CategorySlug | '')}
            >
              <option value="">Усі 8 категорій</option>
              {CATEGORY_SLUGS.map((slug) => (
                <option key={slug} value={slug}>
                  {CATEGORY_LABELS_UK[slug]}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => {
            setEditingProduct(null);
            setModalOpen(true);
          }}
          leftIcon={<Plus className="h-4 w-4" strokeWidth={1.5} />}
        >
          Додати товар
        </Button>
      </Card>

      {error && (
        <Card className="border-[var(--danger-border)] bg-[var(--danger-soft)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-[var(--danger)]">
              <AlertCircle className="h-5 w-5 shrink-0" strokeWidth={1.5} />
              <p className="text-sm font-medium">{error}</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void fetchProducts()}
              leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
            >
              Спробувати ще раз
            </Button>
          </div>
        </Card>
      )}

      {/* Products table */}
      {!loading && !error && products.length === 0 ? (
        <EmptyState
          icon={<Boxes className="h-5 w-5" strokeWidth={1.5} />}
          title="Товарів не знайдено"
          description={
            hasFilters
              ? 'За заданим пошуковим запитом або категорією позицій немає'
              : 'У каталозі ще немає комплектуючих'
          }
          action={
            hasFilters ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('');
                }}
              >
                Скинути фільтри
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => {
                  setEditingProduct(null);
                  setModalOpen(true);
                }}
                leftIcon={<Plus className="h-4 w-4" strokeWidth={1.5} />}
              >
                Додати товар
              </Button>
            )
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          {!loading && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-xs leading-4 text-[var(--text-muted)]">
              <span className="font-mono tabular-nums">Показано {products.length} поз.</span>
              <span>Натисніть на ціну або залишок для швидкого редагування</span>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-page)] text-xs text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Товар</th>
                  <th className="px-3 py-3 font-medium">Категорія</th>
                  <th className="px-3 py-3 text-right font-medium">Ціна</th>
                  <th className="px-3 py-3 text-right font-medium">Залишок</th>
                  <th className="px-3 py-3 text-center font-medium">Статус</th>
                  <th className="px-4 py-3 text-right font-medium">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {loading
                  ? Array.from({ length: 6 }).map((_, idx) => (
                      <tr key={idx}>
                        <td colSpan={6} className="px-4 py-3">
                          <Skeleton className="h-10 w-full" />
                        </td>
                      </tr>
                    ))
                  : products.map((product) => {
                      const isQuickEditing = quickEditId === product.id;

                      return (
                        <tr
                          key={product.id}
                          className={`transition-colors duration-150 ${
                            isQuickEditing
                              ? 'bg-[var(--accent-soft)]'
                              : 'hover:bg-[var(--bg-page)]'
                          }`}
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-studio)] p-1">
                                <img
                                  src={product.imageUrl}
                                  alt={product.name}
                                  loading="lazy"
                                  className="h-full w-full object-contain mix-blend-multiply"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="max-w-xs truncate text-sm font-medium text-[var(--text-primary)]">
                                  {product.name}
                                </div>
                                <div className="mt-1 font-mono text-xs leading-4 text-[var(--text-muted)]">
                                  {product.sku} · {product.brand}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-3 py-3 text-xs text-[var(--text-secondary)]">
                            {product.categoryNameUk}
                          </td>

                          <td className="px-3 py-3 text-right whitespace-nowrap">
                            {isQuickEditing ? (
                              <input
                                type="number"
                                min={1}
                                value={quickPrice}
                                onChange={(e) => setQuickPrice(e.target.value)}
                                className="h-8 w-24 rounded-lg border border-[var(--accent)] bg-[var(--bg-surface)] px-2 text-right font-mono text-xs font-medium tabular-nums text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                                aria-label="Швидке редагування ціни"
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => startQuickEdit(product)}
                                title="Натисніть для швидкого редагування ціни та залишку"
                                className="rounded font-mono text-sm font-medium tabular-nums text-[var(--text-primary)] underline decoration-dashed decoration-[var(--border-strong)] underline-offset-4 transition-colors duration-150 hover:text-[var(--accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer"
                              >
                                {formatUah(product.price)}
                              </button>
                            )}
                          </td>

                          <td className="px-3 py-3 text-right whitespace-nowrap">
                            {isQuickEditing ? (
                              <input
                                type="number"
                                min={0}
                                value={quickStock}
                                onChange={(e) => setQuickStock(e.target.value)}
                                className="h-8 w-16 rounded-lg border border-[var(--accent)] bg-[var(--bg-surface)] px-2 text-right font-mono text-xs font-medium tabular-nums text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                                aria-label="Швидке редагування залишку"
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => startQuickEdit(product)}
                                title="Натисніть для швидкого редагування залишку"
                                className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer"
                              >
                                <StatusBadge kind="stock" stock={product.stock} showCount />
                              </button>
                            )}
                          </td>

                          <td className="px-3 py-3 text-center whitespace-nowrap">
                            <Badge tone={product.isActive ? 'emerald' : 'neutral'}>
                              {product.isActive ? 'Активний' : 'Архів'}
                            </Badge>
                          </td>

                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              {isQuickEditing ? (
                                <>
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    loading={savingQuick}
                                    onClick={() => handleQuickSave(product)}
                                    aria-label="Зберегти ціну та залишок"
                                    className="w-8 px-0"
                                  >
                                    <Check className="h-4 w-4" strokeWidth={1.5} />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setQuickEditId(null)}
                                    aria-label="Скасувати швидке редагування"
                                    className="w-8 px-0"
                                  >
                                    <X className="h-4 w-4" strokeWidth={1.5} />
                                  </Button>
                                </>
                              ) : (
                                <>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      setEditingProduct(product);
                                      setModalOpen(true);
                                    }}
                                    aria-label={`Редагувати ${product.name}`}
                                    title="Повне редагування товару та характеристик"
                                    className="w-8 px-0 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                  >
                                    <Pencil className="h-4 w-4" strokeWidth={1.5} />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDelete(product)}
                                    aria-label={`Видалити ${product.name}`}
                                    title="Видалити або деактивувати товар"
                                    className="w-8 px-0 text-[var(--text-muted)] hover:text-[var(--danger)]"
                                  >
                                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                                  </Button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <ProductFormModal
        open={modalOpen}
        editingProduct={editingProduct}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          void fetchProducts();
        }}
      />
    </div>
  );
}
