import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, RefreshCw, SlidersHorizontal, Wrench } from 'lucide-react';
import type { CategoryDto, ProductDto } from '@riglab/shared';
import { CategoryIcon, ProductCard } from '../components/common';
import { Badge, Button, Card, ProductCardSkeleton, Skeleton } from '../components/ui';
import { catalogApi } from '../services/api';

const BENCH_PREVIEW_SLOTS = [
  {
    code: '01',
    slot: 'CPU',
    name: 'AMD Ryzen 7 7800X3D',
    spec: 'AM5 · 120 Вт',
  },
  {
    code: '02',
    slot: 'GPU',
    name: 'Sapphire NITRO+ RX 7800 XT 16GB',
    spec: '16 ГБ · 263 Вт',
  },
  {
    code: '03',
    slot: 'MB',
    name: 'MSI MAG B650 TOMAHAWK WIFI',
    spec: 'ATX · DDR5',
  },
  {
    code: '04',
    slot: 'PSU',
    name: 'be quiet! Pure Power 12 M 850W',
    spec: '850 Вт · Gold',
  },
] as const;

const BENCH_GALLERY = [
  {
    src: '/images/gpu-triple.jpg',
    alt: 'Відеокарта Sapphire NITRO+ Radeon RX 7800 XT',
    label: 'GPU · 263 Вт',
  },
  {
    src: '/images/cpu-amd.jpg',
    alt: 'Процесор AMD Ryzen 7 7800X3D',
    label: 'CPU · AM5',
  },
  {
    src: '/images/mb-atx.jpg',
    alt: 'Материнська плата MSI MAG B650 TOMAHAWK WIFI',
    label: 'MB · ATX',
  },
] as const;

const RIGLAB_PRINCIPLES = [
  {
    index: '01',
    title: 'Перевірка 8 правил сумісності',
    description:
      'Конфігуратор автоматично фільтрує несумісні материнські плати, модулі пам’яті, габаритні відеокарти та слабкі блоки живлення.',
  },
  {
    index: '02',
    title: 'Збірка та тестування за 1 500 ₴',
    description:
      'Замовте комплектуючі разом із кабель-менеджментом, оновленням BIOS і стрес-тестуванням системи перед видачею.',
  },
  {
    index: '03',
    title: 'Специфікації та накладні формату A4',
    description:
      'Формуйте структуровану специфікацію збірки з енергоспоживанням і товарний чек замовлення, готові до друку або збереження у PDF.',
  },
] as const;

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
    <div className="space-y-12 sm:space-y-16">
      {/* Hero Section */}
      <section className="grid items-center gap-8 pt-2 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 lg:col-span-6">
          <div className="inline-flex items-center gap-2 text-xs leading-4 text-[var(--text-secondary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
            <span className="font-mono">RigLab · Конфігуратор та каталог ПК</span>
          </div>

          <h1 className="mt-4 text-3xl leading-[1.08] font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-5xl">
            Підбір комплектуючих і перевірка сумісності ПК
          </h1>

          <p className="mt-4 max-w-xl text-base leading-7 text-[var(--text-secondary)] sm:text-lg">
            Каталог актуального «заліза» з математичною перевіркою 8 правил сумісності, точним
            розрахунком потужності блока живлення та автопідбором збірки під ваш бюджет.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/configurator">
              <Button size="lg" leftIcon={<Wrench className="h-4 w-4" strokeWidth={1.5} />}>
                Відкрити конфігуратор ПК
              </Button>
            </Link>
            <Link to="/configurator?autobuild=1">
              <Button
                size="lg"
                variant="outline"
                leftIcon={
                  <SlidersHorizontal
                    className="h-4 w-4 text-[var(--text-secondary)]"
                    strokeWidth={1.5}
                  />
                }
              >
                Автопідбір під бюджет
              </Button>
            </Link>
          </div>

          <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-[var(--border-hairline)] pt-5">
            <div>
              <dt className="text-xs leading-4 text-[var(--text-muted)]">Перевірка вузлів</dt>
              <dd className="mt-1 font-mono text-base font-medium tabular-nums text-[var(--text-primary)] sm:text-lg">
                8 правил
              </dd>
            </div>
            <div>
              <dt className="text-xs leading-4 text-[var(--text-muted)]">Запас потужності БЖ</dt>
              <dd className="mt-1 font-mono text-base font-medium tabular-nums text-[var(--text-primary)] sm:text-lg">
                +30%
              </dd>
            </div>
            <div>
              <dt className="text-xs leading-4 text-[var(--text-muted)]">У каталозі</dt>
              <dd className="mt-1 font-mono text-base font-medium tabular-nums text-[var(--text-primary)] sm:text-lg">
                72 позиції
              </dd>
            </div>
          </dl>
        </div>

        {/* Hero Moment: Live Engineering Build Spec Bench */}
        <div className="min-w-0 lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] [box-shadow:var(--shadow-card)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-3 sm:px-5">
              <span className="font-mono text-xs leading-4 text-[var(--text-secondary)]">
                Стенд конфігурації · AM5 / DDR5
              </span>
              <Badge tone="emerald" dot>
                Сумісно · 8/8
              </Badge>
            </div>

            <div className="grid grid-cols-3 gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-page)] p-3 sm:gap-3 sm:p-4">
              {BENCH_GALLERY.map((item) => (
                <div
                  key={item.label}
                  className="min-w-0 overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                >
                  <div className="aspect-square bg-[var(--bg-studio)] p-1.5 sm:p-2">
                    <img
                      src={item.src}
                      alt={item.alt}
                      loading="eager"
                      fetchPriority="high"
                      className="h-full w-full object-contain mix-blend-multiply"
                    />
                  </div>
                  <div className="truncate border-t border-[var(--border-hairline)] px-2 py-1 font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
                    {item.label}
                  </div>
                </div>
              ))}
            </div>

            <div className="divide-y divide-[var(--border-hairline)] px-4 sm:px-5">
              {BENCH_PREVIEW_SLOTS.map((row) => (
                <div
                  key={row.code}
                  className="flex items-center justify-between gap-2 py-3 text-sm sm:gap-3"
                >
                  <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                    <span className="hidden w-6 shrink-0 font-mono text-xs tabular-nums text-[var(--text-muted)] sm:inline">
                      {row.code}
                    </span>
                    <span className="w-8 shrink-0 font-mono text-xs text-[var(--text-secondary)] sm:w-9">
                      {row.slot}
                    </span>
                    <span className="truncate font-medium text-[var(--text-primary)]">
                      {row.name}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                    {row.spec}
                  </span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-[var(--border-hairline)] bg-[var(--bg-page)] px-4 py-4 sm:grid-cols-2 sm:gap-6 sm:px-5">
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2 text-xs leading-4">
                  <span className="text-[var(--text-secondary)]">Навантаження БЖ</span>
                  <span className="font-mono tabular-nums text-[var(--text-primary)]">
                    463 / 850 Вт (54%)
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div className="h-full w-[54%] rounded-full bg-[var(--accent)]" />
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2 text-xs leading-4">
                  <span className="text-[var(--text-secondary)]">Баланс CPU / GPU</span>
                  <span className="font-mono tabular-nums text-[var(--positive)]">
                    89% · Збалансовано
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div className="h-full w-[89%] rounded-full bg-[var(--positive)]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Error alert if API failed */}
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
              onClick={() => void loadData()}
              leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
            >
              Спробувати ще раз
            </Button>
          </div>
        </Card>
      )}

      {/* Categories Grid */}
      <section>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl leading-8 font-medium tracking-[-0.01em] text-[var(--text-primary)]">
              Категорії комплектуючих
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Оберіть категорію для фільтрації за технічними характеристиками
            </p>
          </div>
          <Link
            to="/catalog"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-text)] transition-opacity duration-150 hover:opacity-80"
          >
            Усі товари
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {loading
            ? Array.from({ length: 8 }).map((_, i) => (
                <Card key={i} padding="sm">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-9 w-9 rounded-lg" />
                    <Skeleton className="h-4 w-6" />
                  </div>
                  <Skeleton className="mt-4 h-4 w-28" />
                  <Skeleton className="mt-2 h-3 w-16" />
                </Card>
              ))
            : categories.map((cat, idx) => (
                <Link key={cat.id} to={`/catalog?category=${cat.slug}`} className="group block">
                  <Card hover padding="sm" className="h-full">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-raised)] text-[var(--text-secondary)] transition-colors duration-150 group-hover:border-[var(--accent-border)] group-hover:text-[var(--accent-text)]">
                        <CategoryIcon slug={cat.slug} className="h-4 w-4" strokeWidth={1.5} />
                      </div>
                      <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <h3 className="mt-4 text-sm font-medium text-[var(--text-primary)]">
                      {cat.nameUk}
                    </h3>
                    <p className="mt-1 font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
                      {cat.productCount ?? 0} позицій
                    </p>
                  </Card>
                </Link>
              ))}
        </div>
      </section>

      {/* Popular Products */}
      <section>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl leading-8 font-medium tracking-[-0.01em] text-[var(--text-primary)]">
              Популярні комплектуючі
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Найвищий рейтинг покупців і оптимальне співвідношення ціни та продуктивності
            </p>
          </div>
          <Link
            to="/catalog?sort=popular"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-text)] transition-opacity duration-150 hover:opacity-80"
          >
            Дивитись каталог
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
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
        {RIGLAB_PRINCIPLES.map((item) => (
          <Card key={item.index} padding="md">
            <span className="font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
              {item.index}
            </span>
            <h3 className="mt-3 text-base font-medium text-[var(--text-primary)]">{item.title}</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
              {item.description}
            </p>
          </Card>
        ))}
      </section>
    </div>
  );
}
