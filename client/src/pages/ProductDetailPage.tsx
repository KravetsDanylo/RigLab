import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  ChevronRight,
  Gauge,
  MessageSquare,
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
      pushToast('Ваш відгук успішно збережено!', 'success');
      await loadProduct();
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Не вдалося зберегти відгук');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-72" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Skeleton className="aspect-square rounded-2xl lg:col-span-5" />
          <div className="space-y-4 lg:col-span-7">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-11 w-64" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <Card className="border-rose-200 bg-rose-50 dark:border-rose-900/60 dark:bg-rose-950/30">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-rose-800 dark:text-rose-200">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <p className="text-sm font-medium">{error ?? 'Товар не знайдено'}</p>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void loadProduct()}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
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
        className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400"
      >
        <Link to="/" className="hover:text-indigo-600 dark:hover:text-indigo-400">
          Головна
        </Link>
        <ChevronRight className="h-4 w-4" />
        <Link to="/catalog" className="hover:text-indigo-600 dark:hover:text-indigo-400">
          Каталог
        </Link>
        <ChevronRight className="h-4 w-4" />
        <Link
          to={`/catalog?category=${product.categorySlug}`}
          className="hover:text-indigo-600 dark:hover:text-indigo-400"
        >
          {product.categoryNameUk}
        </Link>
        <ChevronRight className="h-4 w-4" />
        <span className="font-medium text-slate-900 dark:text-slate-100">{product.name}</span>
      </nav>

      {/* Main Product Showcase */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Card padding="lg" className="bg-slate-50 dark:bg-slate-900">
            <div className="aspect-square overflow-hidden rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/50">
              <img
                src={product.imageUrl}
                alt={product.name}
                className="h-full w-full rounded-xl object-contain"
              />
            </div>
          </Card>
        </div>

        <div className="space-y-5 lg:col-span-7">
          <Card padding="lg" className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge kind="stock" stock={product.stock} showCount />
                {!product.isActive && <Badge tone="neutral">Архівний товар</Badge>}
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  SKU: {product.sku}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-sm">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span className="font-bold text-slate-900 tabular-nums dark:text-white">
                  {product.rating.toFixed(1)}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  ({product.reviewsCount} відгуків)
                </span>
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                {product.brand} · {product.categoryNameUk}
              </p>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                {product.name}
              </h1>
            </div>

            <div className="flex flex-wrap gap-2">
              {keySpecs.map((badge) => (
                <SpecBadge key={badge} label={badge} highlight />
              ))}
            </div>

            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {product.description}
            </p>

            {/* Performance Index Bar */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                  <Gauge className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  Індекс продуктивності RigLab
                </span>
                <span className="tabular-nums text-indigo-600 dark:text-indigo-400">
                  {product.performanceScore} / 100
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all dark:bg-indigo-500"
                  style={{ width: `${product.performanceScore}%` }}
                />
              </div>
            </div>

            {/* Price & CTAs */}
            <div className="flex flex-col gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
              <PriceDisplay amount={product.price} size="xl" />

              <div className="flex flex-wrap gap-2">
                <Button
                  size="lg"
                  disabled={!product.isActive || product.stock <= 0}
                  leftIcon={<ShoppingCart className="h-4 w-4" />}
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
                  leftIcon={isInBuild ? <Check className="h-4 w-4" /> : <Wrench className="h-4 w-4" />}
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
                  leftIcon={<Scale className="h-4 w-4" />}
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
        <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">
          Технічні характеристики
        </h2>
        <Card padding="none" className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {specRows.map((row, index) => (
                <tr
                  key={row.key}
                  className={
                    index % 2 === 0
                      ? 'bg-white dark:bg-slate-900'
                      : 'bg-slate-50/70 dark:bg-slate-950/40'
                  }
                >
                  <th className="w-1/2 px-5 py-3 font-medium text-slate-600 sm:w-2/5 dark:text-slate-400">
                    {row.label}
                  </th>
                  <td className="px-5 py-3 font-semibold text-slate-900 dark:text-slate-100">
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
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Сумісні комплектуючі
              </h2>
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                Підібрано автоматично системою перевірки сумісності на основі технічних специфікацій
              </p>
            </div>
            <Link
              to="/configurator"
              className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Відкрити конфігуратор ПК →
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
        <div className="space-y-4 lg:col-span-7">
          <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
            <MessageSquare className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            Відгуки покупців ({product.reviews.length})
          </h2>

          {product.reviews.length === 0 ? (
            <Card>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Поки що немає відгуків для цього товару. Станьте першим, хто поділиться досвідом
                використання!
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {product.reviews.map((rev) => (
                <Card key={rev.id} padding="sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {rev.userName}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }, (_, idx) => (
                          <Star
                            key={idx}
                            className={`h-3.5 w-3.5 ${
                              idx < rev.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300 dark:text-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {formatDateUk(rev.createdAt)}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {rev.comment}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <Card>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Залишити відгук</h3>
            {user ? (
              <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Ваша оцінка
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        aria-label={`Оцінка ${star}`}
                        className="rounded-md p-1 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Star
                          className={`h-6 w-6 ${
                            star <= reviewRating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300 dark:text-slate-700'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {reviewRating} / 5
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="review-comment"
                    className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Коментар
                  </label>
                  <textarea
                    id="review-comment"
                    rows={4}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Поділіться враженнями від продуктивності, температур та сумісності..."
                    className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>

                {reviewError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {reviewError}
                  </p>
                )}

                <Button type="submit" loading={submittingReview} className="w-full">
                  Опублікувати відгук
                </Button>
              </form>
            ) : (
              <div className="mt-3 space-y-3 text-sm text-slate-600 dark:text-slate-400">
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
