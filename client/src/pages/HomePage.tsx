import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileText,
  Gauge,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import type { CategoryDto, ProductDto } from '@riglab/shared';
import { CategoryIcon, ProductCard } from '../components/common';
import { Badge, Button, Card, ProductCardSkeleton, Skeleton } from '../components/ui';
import { catalogApi } from '../services/api';

export function HomePage() {
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [featured, setFeatured] = useState<ProductDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [catRes, prodRes] = await Promise.all([
        catalogApi.getCategories(),
        catalogApi.getProducts({ sort: 'popular', limit: 8 }),
      ]);
      setCategories(catRes.data);
      setFeatured(prodRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не вдалося завантажити дані каталогу');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-200/80 bg-linear-to-br from-white via-indigo-50/60 to-slate-100 p-6 shadow-xs sm:p-10 lg:p-12 dark:border-indigo-900/60 dark:from-slate-900 dark:via-indigo-950/40 dark:to-slate-900">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Badge tone="indigo" className="mb-4">
              <Sparkles className="h-3.5 w-3.5" />
              Інтелектуальна система підбору ПК
            </Badge>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl dark:text-white">
              Зберіть ідеальний ПК без помилок сумісності
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              RigLab поєднує каталог актуальних комплектуючих із математичною перевіркою 8 правил
              сумісності, точним розрахунком блока живлення та автоматичним підбором збірки під ваш
              бюджет.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/configurator">
                <Button size="lg" leftIcon={<Wrench className="h-4 w-4" />}>
                  Відкрити конфігуратор ПК
                </Button>
              </Link>
              <Link to="/configurator?autobuild=1">
                <Button
                  size="lg"
                  variant="outline"
                  leftIcon={<Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />}
                >
                  Автопідбір під бюджет
                </Button>
              </Link>
              <Link to="/catalog">
                <Button size="lg" variant="ghost" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Перейти в каталог
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:col-span-5">
            <Card padding="sm" className="bg-white/90 dark:bg-slate-900/90">
              <ShieldCheck className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              <p className="mt-2.5 text-xl font-extrabold text-slate-900 dark:text-white">8 правил</p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Миттєва перевірка сокетів, ОЗП, габаритів та портів
              </p>
            </Card>
            <Card padding="sm" className="bg-white/90 dark:bg-slate-900/90">
              <Zap className="h-6 w-6 text-amber-500" />
              <p className="mt-2.5 text-xl font-extrabold text-slate-900 dark:text-white">+30% запас</p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Точний розрахунок потужності БЖ під пікове навантаження
              </p>
            </Card>
            <Card padding="sm" className="bg-white/90 dark:bg-slate-900/90">
              <Gauge className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              <p className="mt-2.5 text-xl font-extrabold text-slate-900 dark:text-white">Баланс</p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Аналіз CPU/GPU bottleneck та підбір під 3 сценарії
              </p>
            </Card>
            <Card padding="sm" className="bg-white/90 dark:bg-slate-900/90">
              <Cpu className="h-6 w-6 text-sky-600 dark:text-sky-400" />
              <p className="mt-2.5 text-xl font-extrabold text-slate-900 dark:text-white">72 позиції</p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                AM4, AM5, LGA1700, DDR4/DDR5, актуальні відеокарти та СРО
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Error alert if API failed */}
      {error && (
        <Card className="border-rose-200 bg-rose-50 dark:border-rose-900/60 dark:bg-rose-950/30">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-rose-800 dark:text-rose-200">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <p className="text-sm font-medium">{error}</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void loadData()}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Спробувати ще раз
            </Button>
          </div>
        </Card>
      )}

      {/* Categories Grid */}
      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Категорії комплектуючих
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Оберіть категорію для фільтрації за технічними характеристиками
            </p>
          </div>
          <Link
            to="/catalog"
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
          >
            Усі товари
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {loading
            ? Array.from({ length: 8 }).map((_, i) => (
                <Card key={i} padding="sm">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <Skeleton className="mt-3 h-4 w-28" />
                  <Skeleton className="mt-1.5 h-3 w-16" />
                </Card>
              ))
            : categories.map((cat) => (
                <Link key={cat.id} to={`/catalog?category=${cat.slug}`} className="group block">
                  <Card hover padding="sm" className="h-full">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white dark:bg-indigo-950/70 dark:text-indigo-400 dark:group-hover:bg-indigo-500">
                      <CategoryIcon slug={cat.slug} className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {cat.nameUk}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {cat.productCount ?? 0} позицій
                    </p>
                  </Card>
                </Link>
              ))}
        </div>
      </section>

      {/* Popular Products */}
      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Популярні комплектуючі
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Найвищий рейтинг покупців та оптимальне співвідношення ціни й продуктивності
            </p>
          </div>
          <Link
            to="/catalog?sort=popular"
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
          >
            Дивитись каталог
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : featured.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </section>

      {/* Advantages */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
            Гарантія повної сумісності
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Автоматична фільтрація у конфігураторі приховує несумісні плати, модулі пам’яті,
            задовгі відеокарти та слабкі блоки живлення.
          </p>
        </Card>

        <Card>
          <Wrench className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
            Професійна збірка та тестування
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Замовте комплектуючі разом із послугою кабель-менеджменту, оновлення BIOS та
            стрес-тестування за фіксовану вартість 1 500 ₴.
          </p>
        </Card>

        <Card>
          <FileText className="h-6 w-6 text-sky-600 dark:text-sky-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
            Друковані A4-специфікації та чеки
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Отримуйте охайну специфікацію конфігурації ПК з енергоспоживанням та товарну накладну
            замовлення, готову до друку або збереження у PDF.
          </p>
        </Card>
      </section>
    </div>
  );
}
