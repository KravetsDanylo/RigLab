import { useCallback, useEffect, useState } from 'react';
import { Check, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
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
    try {
      const res = await adminApi.listProducts(token, {
        category: categoryFilter || undefined,
        search: debouncedSearch || undefined,
      });
      setProducts(res.data);
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Не вдалося завантажити товари', 'error');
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

  return (
    <div className="space-y-4">
      {/* Filter toolbar */}
      <Card padding="sm" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Пошук за назвою, брендом або SKU..."
              leftIcon={<Search className="h-4 w-4" />}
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
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Додати товар
        </Button>
      </Card>

      {/* Products table */}
      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Товар</th>
                <th className="px-3 py-3 font-semibold">Категорія</th>
                <th className="px-3 py-3 text-right font-semibold">Ціна</th>
                <th className="px-3 py-3 text-right font-semibold">Залишок</th>
                <th className="px-3 py-3 text-center font-semibold">Статус</th>
                <th className="px-4 py-3 text-right font-semibold">Дії</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx}>
                    <td colSpan={6} className="px-4 py-3">
                      <Skeleton className="h-9 w-full" />
                    </td>
                  </tr>
                ))
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                    Товарів за заданим фільтром не знайдено
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const isQuickEditing = quickEditId === product.id;

                  return (
                    <tr
                      key={product.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 bg-slate-50 object-contain p-1 dark:border-slate-800 dark:bg-slate-800"
                          />
                          <div className="min-w-0">
                            <div className="max-w-xs truncate font-semibold text-slate-900 dark:text-slate-100">
                              {product.name}
                            </div>
                            <div className="font-mono text-[11px] text-slate-400">
                              {product.sku} · {product.brand}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {product.categoryNameUk}
                      </td>

                      <td className="px-3 py-3 text-right">
                        {isQuickEditing ? (
                          <input
                            type="number"
                            min={1}
                            value={quickPrice}
                            onChange={(e) => setQuickPrice(e.target.value)}
                            className="w-24 rounded-md border border-indigo-400 bg-white px-2 py-1 text-right text-xs font-semibold tabular-nums dark:bg-slate-950"
                            aria-label="Швидке редагування ціни"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => startQuickEdit(product)}
                            title="Натисніть для швидкого редагування ціни та залишку"
                            className="font-semibold tabular-nums text-slate-900 underline decoration-dashed decoration-slate-300 underline-offset-4 hover:text-indigo-600 dark:text-slate-100 dark:decoration-slate-700 cursor-pointer"
                          >
                            {formatUah(product.price)}
                          </button>
                        )}
                      </td>

                      <td className="px-3 py-3 text-right">
                        {isQuickEditing ? (
                          <input
                            type="number"
                            min={0}
                            value={quickStock}
                            onChange={(e) => setQuickStock(e.target.value)}
                            className="w-16 rounded-md border border-indigo-400 bg-white px-2 py-1 text-right text-xs font-semibold tabular-nums dark:bg-slate-950"
                            aria-label="Швидке редагування залишку"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => startQuickEdit(product)}
                            title="Натисніть для швидкого редагування залишку"
                            className="cursor-pointer"
                          >
                            <StatusBadge kind="stock" stock={product.stock} showCount />
                          </button>
                        )}
                      </td>

                      <td className="px-3 py-3 text-center">
                        <Badge tone={product.isActive ? 'emerald' : 'neutral'}>
                          {product.isActive ? 'Активний' : 'Архів'}
                        </Badge>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {isQuickEditing ? (
                            <>
                              <Button
                                variant="primary"
                                size="sm"
                                loading={savingQuick}
                                onClick={() => handleQuickSave(product)}
                                aria-label="Зберегти ціну та залишок"
                                className="px-2"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setQuickEditId(null)}
                                aria-label="Скасувати швидке редагування"
                                className="px-2"
                              >
                                <X className="h-3.5 w-3.5" />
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
                                className="px-2"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(product)}
                                aria-label={`Видалити ${product.name}`}
                                title="Видалити / деактивувати товар"
                                className="px-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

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
