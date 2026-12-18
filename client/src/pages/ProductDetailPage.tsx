import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronRight,
  Gauge,
  RefreshCw,
  Scale,
  ShoppingCart,
  Star,
  Wrench,
} from 'lucide-react';
import type { ProductDetailDto } from '@riglab/shared';
import {
  PriceDisplay,
  ProductCard,
  SpecBadge,
  StatusBadge,
} from '../components/common';
import { Badge, Button, Card, Skeleton } from '../components/ui';
import { catalogApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useCartStore } from '../store/cartStore';
import { useCompareStore } from '../store/compareStore';
import { useConfiguratorStore } from '../store/configuratorStore';
import { useToastStore } from '../store/toastStore';
import { formatDateUk, getKeySpecBadges, getStructuredSpecRows } from '../utils/formatters';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<ProductDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const { user, token } = useAuthStore();
  const addItem = useCartStore((s) => s.addItem);
  const toggleCompare = useCompareStore((s) => s.toggleProduct);
  const isCompared = useCompareStore((s) => s.items.some((i) => i.id === id));
  const setSlot = useConfiguratorStore((s) => s.setSlot);
  const isInBuild = useConfiguratorStore((s) =>
    product ? s.slots[product.categorySlug]?.id === product.id : false,
  );
  const pushToast = useToastStore((s) => s.push);

  const loadProduct = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await catalogApi.getProductById(id);
      setProduct(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не вдалося завантажити картку товару');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadProduct();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [loadProduct]);

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!product || !token) return;
    if (reviewComment.trim().length < 3) {
      setReviewError('Коментар має містити щонайменше 3 символи');
      return;
    }

    setSubmittingReview(true);
    setReviewError(null);
    try {
      await catalogApi.createReview(
        product.id,
        { rating: reviewRating, comment: reviewComment.trim() },
        token,
      );
      setReviewComment('');
      pushToast('Ваш відгук збережено', 'success');
      await loadProduct();
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Не вдалося зберегти відгук');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-4 w-72" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card padding="none" className="overflow-hidden lg:col-span-5">
            <Skeleton className="aspect-square w-full rounded-none" />
            <div className="flex items-center justify-between border-t border-[var(--border-hairline)] px-4 py-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-24" />
            </div>
          </Card>
          <Card padding="lg" className="space-y-5 lg:col-span-7">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-4 w-28" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-8 w-3/4" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-6 w-20" />
            </div>
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-5">
              <Skeleton className="h-8 w-36" />
              <Skeleton className="h-11 w-48" />
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <Card className="border-[var(--danger-border)] bg-[var(--danger-soft)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-[var(--danger)]">
            <AlertCircle className="h-5 w-5 shrink-0" strokeWidth={1.5} />
            <p className="text-sm font-medium">{error ?? 'Товар не знайдено'}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void loadProduct()}
              leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
            >
              Спробувати ще раз
            </Button>
            <Link to="/catalog">
              <Button size="sm">Повернутись до каталогу</Button>
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  const keySpecs = getKeySpecBadges(product);
  const specRows = getStructuredSpecRows(product);

  return (
    <div className="space-y-10">
      {/* Breadcrumbs */}
      <nav
        aria-label="Навігаційний ланцюжок"
        className="flex flex-wrap items-center gap-1.5 text-xs leading-4 text-[var(--text-muted)]"
      >
        <Link
          to="/"
          className="transition-colors duration-150 hover:text-[var(--text-primary)]"
        >
          Головна
        </Link>
        <ChevronRight className="h-4 w-4 shrink-0" strokeWidth={1.5} />
        <Link
          to="/catalog"
          className="transition-colors duration-150 hover:text-[var(--text-primary)]"
        >
          Каталог
        </Link>
        <ChevronRight className="h-4 w-4 shrink-0" strokeWidth={1.5} />
        <Link
          to={`/catalog?category=${product.categorySlug}`}
          className="transition-colors duration-150 hover:text-[var(--text-primary)]"
        >
          {product.categoryNameUk}
        </Link>
        <ChevronRight className="h-4 w-4 shrink-0" strokeWidth={1.5} />
        <span className="font-medium text-[var(--text-primary)]">{product.name}</span>
      </nav>

      {/* Main Product Showcase */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Card padding="none" className="overflow-hidden">
            <div className="aspect-square bg-[var(--bg-studio)] p-6 sm:p-8">
              <img
                src={product.imageUrl}
                alt={product.name}
                className="h-full w-full object-contain mix-blend-multiply"
              />
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 font-mono text-xs leading-4 text-[var(--text-muted)]">
              <span className="truncate">{product.categoryNameUk}</span>
              <span className="shrink-0 tabular-nums">{product.sku}</span>
            </div>
          </Card>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <Card padding="lg" className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge kind="stock" stock={product.stock} showCount />
                {!product.isActive && <Badge tone="neutral">Архівний товар</Badge>}
                <span className="font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
                  SKU: {product.sku}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs leading-4">
                <Star className="h-4 w-4 fill-amber-500 text-amber-500" strokeWidth={1.5} />
                <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                  {product.rating.toFixed(1)}
                </span>
                <span className="text-[var(--text-muted)] tabular-nums">
                  ({product.reviewsCount} відгуків)
                </span>
              </div>
            </div>

            <div>
              <div className="inline-flex items-center gap-2 text-xs leading-4 text-[var(--text-secondary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                <span className="font-mono">
                  {product.brand} · {product.categoryNameUk}
                </span>
              </div>
              <h1 className="mt-2 text-2xl leading-tight font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
                {product.name}
              </h1>
            </div>

            <div className="flex flex-wrap gap-2">
              {keySpecs.map((badge) => (
                <SpecBadge key={badge} label={badge} />
              ))}
            </div>

            <p className="text-sm leading-6 text-[var(--text-secondary)]">
              {product.description}
            </p>

            {/* Performance Index Bar */}
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4">
              <div className="flex items-center justify-between gap-2 text-xs leading-4">
                <span className="inline-flex items-center gap-2 font-medium text-[var(--text-secondary)]">
                  <Gauge className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} />
                  Індекс продуктивності RigLab
                </span>
                <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                  {product.performanceScore} / 100
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className="h-full w-full origin-left rounded-full bg-[var(--accent)] transition-transform duration-200 ease-[var(--ease-riglab)]"
                  style={{
                    transform: `scaleX(${Math.min(100, Math.max(0, product.performanceScore)) / 100})`,
                  }}
                />
              </div>
            </div>

            {/* Price & CTAs */}
            <div className="flex flex-col gap-4 border-t border-[var(--border-hairline)] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <PriceDisplay amount={product.price} size="xl" />

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="lg"
                  disabled={!product.isActive || product.stock <= 0}
                  leftIcon={<ShoppingCart className="h-4 w-4" strokeWidth={1.5} />}
                  className="w-full sm:w-auto"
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
                  Додати в кошик
                </Button>
                <Button
                  size="lg"
                  disabled={!product.isActive}
                  variant={isInBuild ? 'secondary' : 'outline'}
                  className="flex-1 sm:flex-none"
                  leftIcon={
                    isInBuild ? (
                      <Check className="h-4 w-4" strokeWidth={1.75} />
                    ) : (
                      <Wrench className="h-4 w-4" strokeWidth={1.5} />
                    )
                  }
                  onClick={() => {
                    setSlot(product.categorySlug, product);
                    pushToast(`«${product.name}» додано у конфігуратор ПК`, 'success');
                  }}
                >
                  {isInBuild ? 'У збірці' : 'У конфігуратор'}
                </Button>
                <Button
                  size="lg"
                  variant={isCompared ? 'secondary' : 'outline'}
                  className="flex-1 sm:flex-none"
                  leftIcon={<Scale className="h-4 w-4" strokeWidth={1.5} />}
                  onClick={() => {
                    const res = toggleCompare(product);
                    pushToast(res.message, res.status === 'limit_reached' ? 'warning' : 'info');
                  }}
                >
                  {isCompared ? 'У порівнянні' : 'Порівняти'}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Technical Specifications Table */}
      <section>
        <h2 className="mb-4 text-xl leading-7 font-medium tracking-[-0.01em] text-[var(--text-primary)]">
          Технічні характеристики
        </h2>
        <Card padding="none" className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {specRows.map((row, index) => (
                <tr
                  key={row.key}
                  className={`transition-colors duration-150 hover:bg-[var(--bg-raised)]/60 ${
                    index % 2 === 0 ? 'bg-[var(--bg-surface)]' : 'bg-[var(--bg-page)]/60'
                  }`}
                >
                  <th className="w-1/2 px-4 py-3 font-normal text-[var(--text-secondary)] sm:w-2/5 sm:px-5">
                    {row.label}
                  </th>
                  <td
                    className={`px-4 py-3 font-medium tabular-nums break-words text-[var(--text-primary)] sm:px-5 ${
                      row.key === 'sku' || row.key === 'performanceScore' ? 'font-mono text-xs sm:text-sm' : ''
                    }`}
                  >
                    {row.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </section>

      {/* Compatible Components Section */}
      {product.compatibleProducts.length > 0 && (
        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-xl leading-7 font-medium tracking-[-0.01em] text-[var(--text-primary)]">
                Сумісні комплектуючі
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Підібрано автоматично системою перевірки сумісності на основі технічних специфікацій
              </p>
            </div>
            <Link
              to="/configurator"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-text)] transition-opacity duration-150 hover:opacity-80"
            >
              Відкрити конфігуратор ПК
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {product.compatibleProducts.map((comp) => (
              <ProductCard key={comp.id} product={comp} />
            ))}
          </div>
        </section>
      )}

      {/* Customer Reviews */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 lg:col-span-7">
          <div className="flex items-baseline gap-2">
            <h2 className="text-xl leading-7 font-medium tracking-[-0.01em] text-[var(--text-primary)]">
              Відгуки покупців
            </h2>
            <span className="font-mono text-sm tabular-nums text-[var(--text-muted)]">
              {product.reviews.length}
            </span>
          </div>

          {product.reviews.length === 0 ? (
            <Card>
              <p className="text-sm leading-6 text-[var(--text-secondary)]">
                Поки що немає відгуків для цього товару. Поділіться досвідом використання першим.
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {product.reviews.map((rev) => (
                <Card key={rev.id} padding="sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[var(--text-primary)]">
                      {rev.userName}
                    </span>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-0.5" aria-label={`Оцінка ${rev.rating} з 5`}>
                        {Array.from({ length: 5 }, (_, idx) => (
                          <Star
                            key={idx}
                            strokeWidth={1.5}
                            className={`h-4 w-4 ${
                              idx < rev.rating
                                ? 'fill-amber-500 text-amber-500'
                                : 'text-[var(--border-strong)]'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
                        {formatDateUk(rev.createdAt)}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
                    {rev.comment}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 lg:col-span-5">
          <Card>
            <h3 className="text-base font-medium text-[var(--text-primary)]">Залишити відгук</h3>
            {user ? (
              <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--text-secondary)]">
                    Ваша оцінка
                  </label>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        aria-label={`Оцінка ${star}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-150 hover:bg-[var(--bg-raised)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer"
                      >
                        <Star
                          strokeWidth={1.5}
                          className={`h-5 w-5 ${
                            star <= reviewRating
                              ? 'fill-amber-500 text-amber-500'
                              : 'text-[var(--border-strong)]'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 font-mono text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                      {reviewRating} / 5
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="review-comment"
                    className="mb-2 block text-sm font-medium text-[var(--text-secondary)]"
                  >
                    Коментар
                  </label>
                  <textarea
                    id="review-comment"
                    rows={4}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Опишіть продуктивність, температури та сумісність"
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-[border-color,box-shadow] duration-150 ease-[var(--ease-riglab)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                  />
                </div>

                {reviewError && (
                  <p className="text-xs leading-4 text-[var(--danger)]">{reviewError}</p>
                )}

                <Button type="submit" loading={submittingReview} className="w-full">
                  Опублікувати відгук
                </Button>
              </form>
            ) : (
              <div className="mt-3 space-y-4 text-sm leading-6 text-[var(--text-secondary)]">
                <p>Щоб додати оцінку та відгук про комплектуючу, увійдіть у свій обліковий запис.</p>
                <Link to={`/auth?redirect=/product/${product.id}`} className="block">
                  <Button variant="outline" className="w-full">
                    Увійти або зареєструватися
                  </Button>
                </Link>
              </div>
            )}
          </Card>
        </div>
      </section>
    </div>
  );
}
