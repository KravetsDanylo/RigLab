import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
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
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 text-xs leading-4 text-[var(--text-secondary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
            <span className="font-mono">R1–R8 · БЖ × 1.3 · Баланс CPU / GPU</span>
          </div>
          <h1 className="mt-2 text-2xl leading-tight font-medium tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
            Інтерактивний конфігуратор ПК
          </h1>
          <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
            Підбирайте комплектуючі вручну з миттєвою фільтрацією сумісних позицій або скористайтеся
            автопідбором під ваш бюджет
          </p>
        </div>

        <Button
          variant="primary"
          size="lg"
          onClick={() => setAutoBuildOpen(true)}
          leftIcon={<SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} />}
          className="w-full shrink-0 sm:w-auto"
        >
          Автопідбір під бюджет
        </Button>
      </div>

      {/* AutoBuild explanation banner */}
      {autoBuildInfo && (
        <Card padding="md" className="border-l-[3px] border-l-[var(--accent)]">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-medium text-[var(--text-primary)]">
                  Збірку сформовано алгоритмом автопідбору
                </h2>
                <Badge tone="indigo">{BUILD_PURPOSE_LABELS_UK[autoBuildInfo.purpose]}</Badge>
                <Badge tone="emerald" dot>
                  <span className="font-mono tabular-nums">
                    Оцінка S(c): {autoBuildInfo.overallScore} / 100
                  </span>
                </Badge>
              </div>
              <p className="mt-2 text-xs leading-5 text-[var(--text-secondary)]">
                {autoBuildInfo.explanation}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--border-hairline)] pt-3 text-xs leading-4 text-[var(--text-secondary)]">
                <span>
                  Бюджет:{' '}
                  <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                    {formatUah(autoBuildInfo.requestedBudget)}
                  </span>
                </span>
                <span>
                  Вартість збірки:{' '}
                  <span className="font-mono font-medium tabular-nums text-[var(--accent-text)]">
                    {formatUah(autoBuildInfo.totalPrice)}
                  </span>
                </span>
                <span>
                  Економія:{' '}
                  <span className="font-mono font-medium tabular-nums text-[var(--positive)]">
                    {formatUah(autoBuildInfo.remainingBudget)}
                  </span>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={dismissAutoBuildInfo}
              aria-label="Приховати пояснення автопідбору"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
        </Card>
      )}

      {/* Progress strip */}
      <Card padding="sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs leading-4 text-[var(--text-secondary)]">
            <span>Прогрес комплектації</span>
            <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
              {selectedCount} / {CATEGORY_SLUGS.length} ({progressPercent}%)
            </span>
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
                  className={`rounded-md border px-2 py-1 text-xs leading-4 font-medium transition-colors duration-150 cursor-pointer ${
                    slotErrors
                      ? 'border-[var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger)]'
                      : slotWarnings
                        ? 'border-[var(--warning-border)] bg-[var(--warning-soft)] text-[var(--warning)]'
                        : filled
                          ? 'border-[var(--positive-border)] bg-[var(--positive-soft)] text-[var(--positive)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-raised)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {CATEGORY_LABELS_UK[slug].split(' ')[0]}
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <div
            className="h-full w-full origin-left rounded-full bg-[var(--accent)] transition-transform duration-200 ease-[var(--ease-riglab)]"
            style={{ transform: `scaleX(${progressPercent / 100})` }}
          />
        </div>
      </Card>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 8 Component Slots */}
        <section className="min-w-0 space-y-3 lg:col-span-8" aria-label="Слоти комплектуючих ПК">
          {CATEGORY_SLUGS.map((slug, index) => {
            const product = slots[slug];
            const slotIssues = issuesBySlot[slug] ?? [];
            const hasError = slotIssues.some((i) => i.severity === 'ERROR');
            const hasWarning = !hasError && slotIssues.some((i) => i.severity === 'WARNING');
            const isOptionalGpu = slug === 'gpu' && cpuHasIgpu;

            const borderTone = hasError
              ? 'border-[var(--danger-border)]'
              : hasWarning
                ? 'border-[var(--warning-border)]'
                : product
                  ? 'border-[var(--border-hairline)]'
                  : 'border-dashed border-[var(--border-strong)]';

            return (
              <div
                key={slug}
                className={`rounded-xl border bg-[var(--bg-surface)] p-4 [box-shadow:var(--shadow-card)] transition-[border-color] duration-150 ease-[var(--ease-riglab)] ${borderTone}`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  {/* Left: slot icon + title / selected product */}
                  <div className="flex min-w-0 flex-1 items-start gap-4">
                    <div
                      className={`flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border-hairline)] ${
                        product
                          ? 'bg-[var(--bg-studio)] p-1'
                          : 'bg-[var(--bg-raised)] text-[var(--text-muted)]'
                      }`}
                    >
                      {product ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="h-full w-full object-contain mix-blend-multiply"
                        />
                      ) : (
                        <CategoryIcon slug={slug} className="h-5 w-5" strokeWidth={1.5} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="text-xs leading-4 font-medium text-[var(--text-secondary)]">
                          {CATEGORY_LABELS_UK[slug]}
                        </span>
                        {isOptionalGpu && !product && (
                          <Badge tone="sky">Опційно (CPU з iGPU)</Badge>
                        )}
                        {product && !hasError && !hasWarning && (
                          <CheckCircle2
                            className="h-4 w-4 text-[var(--positive)]"
                            strokeWidth={1.75}
                          />
                        )}
                        {product && <StatusBadge kind="stock" stock={product.stock} />}
                      </div>

                      {product ? (
                        <>
                          <Link
                            to={`/product/${product.id}`}
                            className="mt-1 block truncate text-sm font-medium text-[var(--text-primary)] transition-colors duration-150 hover:text-[var(--accent-text)] sm:text-base"
                          >
                            {product.name}
                          </Link>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {getKeySpecBadges(product).map((label) => (
                              <SpecBadge key={label} label={label} />
                            ))}
                            <span className="font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
                              Індекс {product.performanceScore}/100
                            </span>
                          </div>
                        </>
                      ) : (
                        <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">
                          {SLOT_HINTS_UK[slug]}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: price + buttons */}
                  <div className="flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-3 sm:shrink-0 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                    {product ? (
                      <>
                        <PriceDisplay amount={product.price} size="md" />
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setActiveSlot(slug)}
                            leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
                          >
                            Замінити
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              clearSlot(slug);
                              pushToast(
                                `Компонент прибрано зі слота «${CATEGORY_LABELS_UK[slug]}»`,
                                'info',
                              );
                            }}
                            aria-label={`Прибрати ${CATEGORY_LABELS_UK[slug]}`}
                            title="Прибрати зі збірки"
                            className="w-8 px-0 text-[var(--text-muted)] hover:text-[var(--danger)]"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                        </div>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setActiveSlot(slug)}
                        leftIcon={<Plus className="h-4 w-4" strokeWidth={1.5} />}
                        className="w-full sm:w-auto"
                      >
                        Обрати
                      </Button>
                    )}
                  </div>
                </div>

                {/* Inline compatibility alerts for this slot */}
                {slotIssues.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-[var(--border-hairline)] pt-3">
                    {slotIssues.map((issue, issueIdx) => {
                      const isErr = issue.severity === 'ERROR';
                      return (
                        <div
                          key={`${issue.ruleCode}-${issueIdx}`}
                          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-5 ${
                            isErr
                              ? 'border-[var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger)]'
                              : 'border-[var(--warning-border)] bg-[var(--warning-soft)] text-[var(--warning)]'
                          }`}
                        >
                          {isErr ? (
                            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                          ) : (
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                          )}
                          <div className="min-w-0">
                            <span className="font-mono font-medium">{issue.ruleCode}:</span>{' '}
                            <span className="text-[var(--text-primary)]">{issue.message}</span>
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
        <div className="min-w-0 lg:col-span-4">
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
