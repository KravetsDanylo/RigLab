import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  BUILD_PURPOSE_LABELS_UK,
  CATEGORY_LABELS_UK,
  CATEGORY_SLUGS,
  type CategorySlug,
  type CompatibilityIssueDto,
  type CpuSpecs,
} from '@riglab/shared';
import { AutoBuildModal } from '../components/configurator/AutoBuildModal';
import { BuildAnalyticsSidebar } from '../components/configurator/BuildAnalyticsSidebar';
import { SaveBuildModal } from '../components/configurator/SaveBuildModal';
import { SlotPickerModal } from '../components/configurator/SlotPickerModal';
import { CategoryIcon } from '../components/common/CategoryIcon';
import { PriceDisplay } from '../components/common/PriceDisplay';
import { SpecBadge } from '../components/common/SpecBadge';
import { StatusBadge } from '../components/common/StatusBadge';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { buildsApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { type ConfiguratorSlots, useConfiguratorStore } from '../store/configuratorStore';
import { useToastStore } from '../store/toastStore';
import { formatUah, getKeySpecBadges } from '../utils/formatters';

const SLOT_HINTS_UK: Record<CategorySlug, string> = {
  cpu: 'Визначає сокет материнської плати, підтримку ОЗП та вимоги до охолодження.',
  motherboard: 'З’єднує процесор, ОЗП, накопичувачі та визначає форм-фактор корпусу.',
  gpu: 'Ключовий компонент для ігор та рендерингу (опційно, якщо процесор має iGPU).',
  ram: 'Має відповідати типу пам’яті (DDR4/DDR5) та ліміту слотів материнської плати.',
  storage: 'Швидкий NVMe M.2 або SATA накопичувач для ОС, програм та ігор.',
  psu: 'Повинен мати запас потужності ≥ 30% від пікового енергоспоживання збірки.',
  case: 'Враховує форм-фактор плати, довжину відеокарти та висоту кулера / радіатора СРО.',
  cooler: 'Підтримка сокета CPU та достатній розсіюваний TDP для стабільних температур.',
};

export function ConfiguratorPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const token = useAuthStore((s) => s.token);
  const slots = useConfiguratorStore((s) => s.slots);
  const validation = useConfiguratorStore((s) => s.validation);
  const isValidating = useConfiguratorStore((s) => s.isValidating);
  const validationError = useConfiguratorStore((s) => s.validationError);
  const autoBuildInfo = useConfiguratorStore((s) => s.autoBuildInfo);
  const clearSlot = useConfiguratorStore((s) => s.clearSlot);
  const setAllSlots = useConfiguratorStore((s) => s.setAllSlots);
  const dismissAutoBuildInfo = useConfiguratorStore((s) => s.dismissAutoBuildInfo);
  const validateCurrentBuild = useConfiguratorStore((s) => s.validateCurrentBuild);
  const pushToast = useToastStore((s) => s.push);

  const [activeSlot, setActiveSlot] = useState<CategorySlug | null>(null);
  const [autoBuildOpen, setAutoBuildOpen] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);

  // Trigger validation on first mount if persisted slots exist
  useEffect(() => {
    const hasSelected = Object.values(slots).some(Boolean);
    if (hasSelected && !validation && !isValidating && !validationError) {
      void validateCurrentBuild();
    }
  }, [slots, validation, isValidating, validationError, validateCurrentBuild]);

  // Handle ?autobuild=1 and ?buildId=... query params
  useEffect(() => {
    const shouldOpenAuto = searchParams.get('autobuild') === '1';
    const buildId = searchParams.get('buildId');

    if (shouldOpenAuto) {
      setAutoBuildOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('autobuild');
      setSearchParams(next, { replace: true });
    }

    if (buildId) {
      const next = new URLSearchParams(searchParams);
      next.delete('buildId');
      setSearchParams(next, { replace: true });

      if (!token) {
        pushToast('Увійдіть в акаунт, щоб завантажити збережену збірку', 'warning');
        return;
      }

      buildsApi
        .getById(buildId, token)
        .then((res) => {
          const loadedSlots: ConfiguratorSlots = {};
          for (const item of res.data.items) {
            loadedSlots[item.slot] = item.product;
          }
          setAllSlots(loadedSlots, undefined, null);
          pushToast(`Збірку «${res.data.name}» завантажено в конфігуратор`, 'success');
        })
        .catch((err: unknown) => {
          pushToast(
            err instanceof Error ? err.message : 'Не вдалося завантажити збережену збірку',
            'error',
          );
        });
    }
  }, [searchParams, setSearchParams, token, setAllSlots, pushToast]);

  const selectedCount = useMemo(
    () => CATEGORY_SLUGS.filter((slug) => Boolean(slots[slug])).length,
    [slots],
  );

  const cpuHasIgpu = useMemo(() => {
    const cpu = slots.cpu;
    if (!cpu) return false;
    return Boolean((cpu.specs as CpuSpecs).hasIntegratedGpu);
  }, [slots.cpu]);

  const issuesBySlot = useMemo(() => {
    const map: Partial<Record<CategorySlug, CompatibilityIssueDto[]>> = {};
    if (!validation) return map;
    for (const issue of validation.issues) {
      for (const s of issue.slots) {
        if (!map[s]) map[s] = [];
        map[s]!.push(issue);
      }
    }
    return map;
  }, [validation]);

  const progressPercent = Math.round((selectedCount / CATEGORY_SLUGS.length) * 100);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Hero header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="indigo">8 правил сумісності (R1–R8)</Badge>
            <Badge tone="sky">Калькулятор БЖ × 1.3</Badge>
            <Badge tone="emerald">Баланс CPU / GPU</Badge>
          </div>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
            Інтерактивний конфігуратор ПК
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Підбирайте комплектуючі вручну з миттєвою фільтрацією сумісних позицій або скористайтеся
            автопідбором під ваш бюджет.
          </p>
        </div>

        <Button
          variant="primary"
          size="lg"
          onClick={() => setAutoBuildOpen(true)}
          leftIcon={<Wand2 className="h-4 w-4" />}
          className="shrink-0"
        >
          Автопідбір під бюджет
        </Button>
      </div>

      {/* AutoBuild explanation banner */}
      {autoBuildInfo && (
        <Card
          padding="md"
          className="mt-5 border-indigo-200 bg-linear-to-r from-indigo-50/90 via-white to-sky-50/80 dark:border-indigo-900/70 dark:from-indigo-950/50 dark:via-slate-900 dark:to-sky-950/30"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Збірку сформовано алгоритмом автопідбору
                  </h2>
                  <Badge tone="indigo">{BUILD_PURPOSE_LABELS_UK[autoBuildInfo.purpose]}</Badge>
                  <Badge tone="emerald">
                    Інтегральна оцінка S(c): {autoBuildInfo.overallScore} / 100
                  </Badge>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {autoBuildInfo.explanation}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                  <span>
                    Бюджет:{' '}
                    <strong className="tabular-nums text-slate-900 dark:text-slate-100">
                      {formatUah(autoBuildInfo.requestedBudget)}
                    </strong>
                  </span>
                  <span>
                    Вартість збірки:{' '}
                    <strong className="tabular-nums text-indigo-700 dark:text-indigo-300">
                      {formatUah(autoBuildInfo.totalPrice)}
                    </strong>
                  </span>
                  <span>
                    Економія:{' '}
                    <strong className="tabular-nums text-emerald-700 dark:text-emerald-400">
                      {formatUah(autoBuildInfo.remainingBudget)}
                    </strong>
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissAutoBuildInfo}
              aria-label="Приховати пояснення автопідбору"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </Card>
      )}

      {/* Progress strip */}
      <Card padding="sm" className="mt-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <span>Прогрес комплектації:</span>
            <strong className="tabular-nums text-slate-900 dark:text-slate-100">
              {selectedCount} з {CATEGORY_SLUGS.length} слотів ({progressPercent}%)
            </strong>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_SLUGS.map((slug) => {
              const filled = Boolean(slots[slug]);
              const slotErrors = (issuesBySlot[slug] ?? []).some((i) => i.severity === 'ERROR');
              const slotWarnings = (issuesBySlot[slug] ?? []).some((i) => i.severity === 'WARNING');
              return (
                <button
                  key={slug}
                  type="button"
                  onClick={() => setActiveSlot(slug)}
                  title={CATEGORY_LABELS_UK[slug]}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                    slotErrors
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                      : slotWarnings
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                        : filled
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                  }`}
                >
                  {CATEGORY_LABELS_UK[slug].split(' ')[0]}
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </Card>

      {/* Main 2-column grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 8 Component Slots */}
        <section className="space-y-3 lg:col-span-8" aria-label="Слоти комплектуючих ПК">
          {CATEGORY_SLUGS.map((slug, index) => {
            const product = slots[slug];
            const slotIssues = issuesBySlot[slug] ?? [];
            const hasError = slotIssues.some((i) => i.severity === 'ERROR');
            const hasWarning = !hasError && slotIssues.some((i) => i.severity === 'WARNING');
            const isOptionalGpu = slug === 'gpu' && cpuHasIgpu;

            const borderTone = hasError
              ? 'border-rose-300 dark:border-rose-800'
              : hasWarning
                ? 'border-amber-300 dark:border-amber-800'
                : product
                  ? 'border-slate-200 dark:border-slate-800'
                  : 'border-dashed border-slate-300 dark:border-slate-700';

            return (
              <div
                key={slug}
                className={`rounded-2xl border bg-white p-4 transition-all dark:bg-slate-900 ${borderTone}`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  {/* Left: slot icon + title / selected product */}
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <div
                      className={`relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border ${
                        product
                          ? 'border-slate-200 bg-slate-50 p-1.5 dark:border-slate-700 dark:bg-slate-800/60'
                          : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-500'
                      }`}
                    >
                      {product ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <CategoryIcon slug={slug} className="h-6 w-6" />
                      )}
                      <span className="absolute top-0.5 left-1 font-mono text-[9px] font-bold text-slate-400">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                          {CATEGORY_LABELS_UK[slug]}
                        </span>
                        {isOptionalGpu && !product && (
                          <Badge tone="sky">Опційно (CPU з iGPU)</Badge>
                        )}
                        {product && !hasError && !hasWarning && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                        )}
                        {product && <StatusBadge kind="stock" stock={product.stock} />}
                      </div>

                      {product ? (
                        <>
                          <Link
                            to={`/product/${product.id}`}
                            className="mt-1 block truncate text-sm font-bold text-slate-900 transition-colors hover:text-indigo-600 sm:text-base dark:text-slate-100 dark:hover:text-indigo-400"
                          >
                            {product.name}
                          </Link>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {getKeySpecBadges(product).map((label) => (
                              <SpecBadge key={label} label={label} />
                            ))}
                            <span className="text-[11px] font-medium text-slate-400">
                              Індекс: {product.performanceScore}/100
                            </span>
                          </div>
                        </>
                      ) : (
                        <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                          {SLOT_HINTS_UK[slug]}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: price + buttons */}
                  <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:shrink-0 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0 dark:border-slate-800">
                    {product ? (
                      <>
                        <PriceDisplay amount={product.price} size="md" />
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setActiveSlot(slug)}
                            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                          >
                            Замінити
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              clearSlot(slug);
                              pushToast(`Компонент прибрано зі слота «${CATEGORY_LABELS_UK[slug]}»`, 'info');
                            }}
                            aria-label={`Прибрати ${CATEGORY_LABELS_UK[slug]}`}
                            title="Прибрати зі збірки"
                            className="px-2 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setActiveSlot(slug)}
                        leftIcon={<Plus className="h-4 w-4" />}
                        className="w-full sm:w-auto"
                      >
                        Обрати
                      </Button>
                    )}
                  </div>
                </div>

                {/* Inline compatibility alerts for this slot */}
                {slotIssues.length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                    {slotIssues.map((issue, issueIdx) => {
                      const isErr = issue.severity === 'ERROR';
                      return (
                        <div
                          key={`${issue.ruleCode}-${issueIdx}`}
                          className={`flex items-start gap-2 rounded-xl px-3 py-2 text-xs ${
                            isErr
                              ? 'bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
                              : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200'
                          }`}
                        >
                          {isErr ? (
                            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          )}
                          <div>
                            <span className="font-mono font-bold">{issue.ruleCode}:</span>{' '}
                            <span>{issue.message}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Right Analytics Sidebar */}
        <div className="lg:col-span-4">
          <BuildAnalyticsSidebar
            onOpenSaveModal={() => setSaveModalOpen(true)}
            onOpenAutoBuild={() => setAutoBuildOpen(true)}
          />
        </div>
      </div>

      {/* Modals */}
      <SlotPickerModal slot={activeSlot} onClose={() => setActiveSlot(null)} />
      <AutoBuildModal open={autoBuildOpen} onClose={() => setAutoBuildOpen(false)} />
      <SaveBuildModal open={saveModalOpen} onClose={() => setSaveModalOpen(false)} />
    </div>
  );
}
