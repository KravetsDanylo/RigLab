import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  Gauge,
  Loader2,
  Printer,
  RotateCcw,
  ShieldAlert,
  ShoppingCart,
  SlidersHorizontal,
  Zap,
} from 'lucide-react';
import {
  CATEGORY_LABELS_UK,
  CATEGORY_SLUGS,
  type BalanceStatus,
  type CategorySlug,
} from '@riglab/shared';
import { useCartStore } from '../../store/cartStore';
import { useConfiguratorStore } from '../../store/configuratorStore';
import { useToastStore } from '../../store/toastStore';
import { PriceDisplay } from '../common/PriceDisplay';
import { StatusBadge } from '../common/StatusBadge';
import { Badge, type BadgeTone } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

interface BuildAnalyticsSidebarProps {
  onOpenSaveModal: () => void;
  onOpenAutoBuild: () => void;
}

const BALANCE_META: Record<BalanceStatus, { label: string; tone: BadgeTone }> = {
  BALANCED: { label: 'Збалансовано', tone: 'emerald' },
  SLIGHT_BOTTLENECK: { label: 'Незначний дисбаланс', tone: 'amber' },
  BOTTLENECK: { label: 'Вузьке місце', tone: 'rose' },
  INCOMPLETE: { label: 'Неповна пара', tone: 'neutral' },
};

export function BuildAnalyticsSidebar({
  onOpenSaveModal,
  onOpenAutoBuild,
}: BuildAnalyticsSidebarProps) {
  const navigate = useNavigate();
  const slots = useConfiguratorStore((s) => s.slots);
  const validation = useConfiguratorStore((s) => s.validation);
  const isValidating = useConfiguratorStore((s) => s.isValidating);
  const validationError = useConfiguratorStore((s) => s.validationError);
  const resetBuild = useConfiguratorStore((s) => s.resetBuild);

  const addManyItems = useCartStore((s) => s.addManyItems);
  const pushToast = useToastStore((s) => s.push);

  const selectedProducts = CATEGORY_SLUGS.map((slug) => slots[slug]).filter(
    (item): item is NonNullable<typeof item> => Boolean(item),
  );
  const selectedCount = selectedProducts.length;
  const totalPrice = selectedProducts.reduce((sum, p) => sum + p.price, 0);
  const outOfStockCount = selectedProducts.filter((p) => p.stock <= 0).length;

  const handleAddBuildToCart = () => {
    const inStock = selectedProducts.filter((p) => p.stock > 0);
    if (inStock.length === 0) {
      pushToast('У збірці немає товарів у наявності для додавання в кошик', 'warning');
      return;
    }
    addManyItems(inStock);
    if (outOfStockCount > 0) {
      pushToast(
        `Додано ${inStock.length} позицій у кошик (${outOfStockCount} відсутні на складі)`,
        'warning',
      );
    } else {
      pushToast(`Усю збірку (${inStock.length} позицій) додано в кошик`, 'success');
    }
    navigate('/cart');
  };

  const handleReset = () => {
    resetBuild();
    pushToast('Конфігурацію очищено', 'info');
  };

  const power = validation?.power ?? null;
  const balance = validation?.balance ?? null;
  const loadPercent = power?.loadPercent ?? null;
  const loadBarColor =
    loadPercent === null
      ? 'bg-[var(--bg-subtle)]'
      : loadPercent <= 70
        ? 'bg-[var(--positive)]'
        : loadPercent <= 85
          ? 'bg-[var(--warning)]'
          : 'bg-[var(--danger)]';

  const breakdownEntries = power
    ? (Object.entries(power.breakdown) as [CategorySlug, number][]).filter(([, w]) => w > 0)
    : [];

  return (
    <aside className="space-y-4 lg:sticky lg:top-20">
      {/* Summary & Compatibility */}
      <Card padding="md" className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs leading-4 font-medium text-[var(--text-muted)]">
              Підсумок збірки
            </p>
            <div className="mt-1">
              <PriceDisplay amount={totalPrice} size="xl" />
            </div>
            <p className="mt-1 text-xs leading-4 text-[var(--text-secondary)]">
              Обрано компонентів:{' '}
              <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                {selectedCount} / 8
              </span>
            </p>
          </div>
          <div className="shrink-0">
            {isValidating ? (
              <Badge tone="indigo">
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                Перевірка
              </Badge>
            ) : validation ? (
              <StatusBadge kind="compatibility" status={validation.status} />
            ) : (
              <Badge tone="neutral">Порожня збірка</Badge>
            )}
          </div>
        </div>

        {/* Validation feedback */}
        {validationError && (
          <div className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] p-3 text-xs leading-5 text-[var(--danger)]">
            {validationError}
          </div>
        )}

        {validation && validation.issues.length > 0 && (
          <div className="space-y-2">
            {validation.issues.map((issue, idx) => {
              const isError = issue.severity === 'ERROR';
              return (
                <div
                  key={`${issue.ruleCode}-${idx}`}
                  className={`rounded-lg border p-3 text-xs leading-5 ${
                    isError
                      ? 'border-[var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger)]'
                      : 'border-[var(--warning-border)] bg-[var(--warning-soft)] text-[var(--warning)]'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {isError ? (
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-current/20 px-1.5 py-0.5 font-mono text-xs leading-4 font-medium">
                          {issue.ruleCode}
                        </span>
                        <span className="font-medium">
                          {isError ? 'Конфлікт сумісності' : 'Попередження'}
                        </span>
                      </div>
                      <p className="text-[var(--text-primary)]">{issue.message}</p>
                      <p className="text-[var(--text-secondary)]">
                        <span className="font-medium text-[var(--text-primary)]">Порада:</span>{' '}
                        {issue.recommendation}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {validation && validation.issues.length === 0 && selectedCount > 0 && (
          <div className="flex items-start gap-3 rounded-lg border border-[var(--positive-border)] bg-[var(--positive-soft)] p-3 text-xs leading-5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--positive)]"
              strokeWidth={1.75}
            />
            <div>
              <p className="font-medium text-[var(--positive)]">
                Конфліктів сумісності не виявлено
              </p>
              <p className="mt-0.5 text-[var(--text-secondary)]">
                Усі обрані комплектуючі пройшли перевірку за правилами R1–R8.
              </p>
            </div>
          </div>
        )}

        {/* Primary actions */}
        <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
          <Button
            variant="primary"
            size="lg"
            disabled={selectedCount === 0}
            onClick={handleAddBuildToCart}
            leftIcon={<ShoppingCart className="h-4 w-4" strokeWidth={1.5} />}
            className="w-full"
          >
            Додати всю збірку в кошик
          </Button>

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="md"
              disabled={selectedCount === 0}
              onClick={onOpenSaveModal}
              leftIcon={<BookmarkPlus className="h-4 w-4" strokeWidth={1.5} />}
              className="w-full"
            >
              Зберегти
            </Button>
            {selectedCount > 0 ? (
              <Link to="/print/build" className="block">
                <Button
                  variant="outline"
                  size="md"
                  leftIcon={<Printer className="h-4 w-4" strokeWidth={1.5} />}
                  className="w-full"
                >
                  Друк (A4)
                </Button>
              </Link>
            ) : (
              <Button
                variant="outline"
                size="md"
                disabled
                leftIcon={<Printer className="h-4 w-4" strokeWidth={1.5} />}
                className="w-full"
              >
                Друк (A4)
              </Button>
            )}
          </div>

          <div className="flex items-center justify-between pt-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={onOpenAutoBuild}
              leftIcon={
                <SlidersHorizontal
                  className="h-4 w-4 text-[var(--text-muted)]"
                  strokeWidth={1.5}
                />
              }
            >
              Автопідбір
            </Button>
            {selectedCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
                leftIcon={<RotateCcw className="h-4 w-4" strokeWidth={1.5} />}
                className="text-[var(--text-muted)] hover:text-[var(--danger)]"
              >
                Очистити
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Power Calculator Card */}
      <Card padding="md" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
            <Zap className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} />
            Калькулятор живлення (БЖ)
          </h3>
          {power && (
            <span className="font-mono text-xs font-medium tabular-nums text-[var(--text-secondary)]">
              {power.totalWatts} Вт
            </span>
          )}
        </div>

        {!power ? (
          <p className="text-xs leading-5 text-[var(--text-muted)]">
            Додайте процесор або відеокарту, щоб розрахувати енергоспоживання та рекомендовану
            потужність блока живлення з запасом 30%.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3">
                <div className="text-[var(--text-muted)]">Пікове споживання</div>
                <div className="mt-1 font-mono text-base font-medium tabular-nums text-[var(--text-primary)]">
                  {power.totalWatts} Вт
                </div>
                <div className="mt-1 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                  база +{power.baseWatts} Вт
                </div>
              </div>
              <div className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3">
                <div className="text-[var(--accent-text)]">Рекомендовано БЖ</div>
                <div className="mt-1 font-mono text-base font-medium tabular-nums text-[var(--accent-text)]">
                  від {power.recommendedPsuWatts} Вт
                </div>
                <div className="mt-1 font-mono text-xs text-[var(--accent-text)] opacity-85">
                  запас × 1.3
                </div>
              </div>
            </div>

            {power.selectedPsuWatts !== null && loadPercent !== null ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs leading-4">
                  <span className="text-[var(--text-secondary)]">
                    Завантаження БЖ ({power.selectedPsuWatts} Вт)
                  </span>
                  <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                    {loadPercent}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className={`h-full w-full origin-left rounded-full transition-transform duration-200 ease-[var(--ease-riglab)] ${loadBarColor}`}
                    style={{ transform: `scaleX(${Math.min(100, loadPercent) / 100})` }}
                  />
                </div>
              </div>
            ) : (
              <p className="text-xs leading-5 text-[var(--text-secondary)]">
                Оберіть блок живлення потужністю не менше{' '}
                <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                  {power.recommendedPsuWatts} Вт
                </span>
                .
              </p>
            )}

            {breakdownEntries.length > 0 && (
              <div className="flex flex-wrap gap-1.5 border-t border-[var(--border-hairline)] pt-3">
                {breakdownEntries.map(([slug, watts]) => (
                  <span
                    key={slug}
                    className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-raised)] px-2 py-0.5 font-mono text-xs leading-4 tabular-nums text-[var(--text-secondary)]"
                  >
                    {CATEGORY_LABELS_UK[slug]}: {watts} Вт
                  </span>
                ))}
                <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-raised)] px-2 py-0.5 font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
                  База: {power.baseWatts} Вт
                </span>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Balance Analyzer Card */}
      <Card padding="md" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
            <Gauge className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} />
            Баланс CPU / GPU
          </h3>
          {balance && (
            <Badge tone={BALANCE_META[balance.status].tone} dot>
              {BALANCE_META[balance.status].label}
            </Badge>
          )}
        </div>

        {!balance || (balance.cpuScore === null && balance.gpuScore === null) ? (
          <p className="text-xs leading-5 text-[var(--text-muted)]">
            Оберіть процесор та відеокарту для оцінки балансу продуктивності та виявлення
            потенційного «вузького місця» (bottleneck).
          </p>
        ) : (
          <div className="space-y-3">
            {balance.cpuScore !== null && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs leading-4">
                  <span className="text-[var(--text-secondary)]">Процесор (CPU)</span>
                  <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                    {balance.cpuScore} / 100
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="h-full w-full origin-left rounded-full bg-[var(--accent)] transition-transform duration-200 ease-[var(--ease-riglab)]"
                    style={{ transform: `scaleX(${Math.min(100, balance.cpuScore) / 100})` }}
                  />
                </div>
              </div>
            )}

            {balance.gpuScore !== null && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs leading-4">
                  <span className="text-[var(--text-secondary)]">Відеокарта (GPU)</span>
                  <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                    {balance.gpuScore} / 100
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="h-full w-full origin-left rounded-full bg-[var(--text-secondary)] transition-transform duration-200 ease-[var(--ease-riglab)]"
                    style={{ transform: `scaleX(${Math.min(100, balance.gpuScore) / 100})` }}
                  />
                </div>
              </div>
            )}

            <p className="text-xs leading-5 text-[var(--text-secondary)]">
              {balance.message}
              {balance.deltaPercent !== null && (
                <span className="ml-1 font-mono font-medium tabular-nums text-[var(--text-primary)]">
                  (Δ = {balance.deltaPercent}%)
                </span>
              )}
            </p>
          </div>
        )}
      </Card>
    </aside>
  );
}
