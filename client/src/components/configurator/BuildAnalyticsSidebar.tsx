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
  Wand2,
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
      ? 'bg-slate-300 dark:bg-slate-700'
      : loadPercent <= 70
        ? 'bg-emerald-500'
        : loadPercent <= 85
          ? 'bg-amber-500'
          : 'bg-rose-500';

  const breakdownEntries = power
    ? (Object.entries(power.breakdown) as [CategorySlug, number][]).filter(([, w]) => w > 0)
    : [];

  return (
    <aside className="space-y-4 lg:sticky lg:top-20">
      {/* Summary & Compatibility */}
      <Card padding="md" className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              Підсумок збірки
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <PriceDisplay amount={totalPrice} size="xl" />
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Обрано компонентів: <strong className="text-slate-800 dark:text-slate-200">{selectedCount} / 8</strong>
            </p>
          </div>
          <div className="shrink-0">
            {isValidating ? (
              <Badge tone="indigo">
                <Loader2 className="h-3 w-3 animate-spin" />
                Перевірка...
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
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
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
                  className={`rounded-xl border p-3 text-xs ${
                    isError
                      ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/80 dark:bg-rose-950/50 dark:text-rose-200'
                      : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/80 dark:bg-amber-950/50 dark:text-amber-200'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {isError ? (
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-black/8 px-1.5 py-0.5 font-mono text-[10px] font-bold dark:bg-white/10">
                          {issue.ruleCode}
                        </span>
                        <span className="font-semibold">
                          {isError ? 'Конфлікт сумісності' : 'Попередження'}
                        </span>
                      </div>
                      <p className="leading-snug">{issue.message}</p>
                      <p className="text-[11px] opacity-85">
                        <strong>Порада:</strong> {issue.recommendation}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {validation && validation.issues.length === 0 && selectedCount > 0 && (
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="font-semibold">Конфліктів сумісності не виявлено</p>
              <p className="mt-0.5 opacity-90">
                Усі обрані комплектуючі пройшли перевірку за правилами R1–R8.
              </p>
            </div>
          </div>
        )}

        {/* Primary actions */}
        <div className="space-y-2 pt-1">
          <Button
            variant="primary"
            size="lg"
            disabled={selectedCount === 0}
            onClick={handleAddBuildToCart}
            leftIcon={<ShoppingCart className="h-4 w-4" />}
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
              leftIcon={<BookmarkPlus className="h-4 w-4" />}
              className="w-full"
            >
              Зберегти
            </Button>
            {selectedCount > 0 ? (
              <Link to="/print/build" className="block">
                <Button
                  variant="outline"
                  size="md"
                  leftIcon={<Printer className="h-4 w-4" />}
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
                leftIcon={<Printer className="h-4 w-4" />}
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
              leftIcon={<Wand2 className="h-3.5 w-3.5 text-indigo-500" />}
            >
              Автопідбір
            </Button>
            {selectedCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                className="text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
              >
                Очистити
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Power Calculator Card */}
      <Card padding="md" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Zap className="h-4 w-4 text-amber-500" />
            Калькулятор живлення (БЖ)
          </h3>
          {power && (
            <span className="text-xs font-bold tabular-nums text-slate-700 dark:text-slate-300">
              {power.totalWatts} Вт
            </span>
          )}
        </div>

        {!power ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Додайте процесор або відеокарту, щоб розрахувати енергоспоживання та рекомендовану
            потужність блока живлення з запасом 30%.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-950/60">
                <div className="text-slate-500 dark:text-slate-400">Пікове споживання</div>
                <div className="mt-0.5 text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  {power.totalWatts} Вт
                </div>
                <div className="text-[11px] text-slate-400">з базою +{power.baseWatts} Вт</div>
              </div>
              <div className="rounded-xl bg-indigo-50/70 p-2.5 dark:bg-indigo-950/40">
                <div className="text-indigo-700 dark:text-indigo-300">Рекомендовано БЖ</div>
                <div className="mt-0.5 text-base font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
                  від {power.recommendedPsuWatts} Вт
                </div>
                <div className="text-[11px] text-indigo-600/80 dark:text-indigo-400/80">
                  запас × 1.3
                </div>
              </div>
            </div>

            {power.selectedPsuWatts !== null && loadPercent !== null ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">
                    Завантаження БЖ ({power.selectedPsuWatts} Вт)
                  </span>
                  <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {loadPercent}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${loadBarColor}`}
                    style={{ width: `${Math.min(100, loadPercent)}%` }}
                  />
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Оберіть блок живлення потужністю не менше{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {power.recommendedPsuWatts} Вт
                </strong>
                .
              </p>
            )}

            {breakdownEntries.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {breakdownEntries.map(([slug, watts]) => (
                  <span
                    key={slug}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {CATEGORY_LABELS_UK[slug]}: {watts} Вт
                  </span>
                ))}
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  База системи: {power.baseWatts} Вт
                </span>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Balance Analyzer Card */}
      <Card padding="md" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Gauge className="h-4 w-4 text-indigo-500" />
            Баланс CPU / GPU
          </h3>
          {balance && (
            <Badge tone={BALANCE_META[balance.status].tone}>
              {BALANCE_META[balance.status].label}
            </Badge>
          )}
        </div>

        {!balance || (balance.cpuScore === null && balance.gpuScore === null) ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Оберіть процесор та відеокарту для оцінки балансу продуктивності та виявлення
            потенційного «вузького місця» (bottleneck).
          </p>
        ) : (
          <div className="space-y-2.5">
            {balance.cpuScore !== null && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Процесор (CPU)</span>
                  <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {balance.cpuScore} / 100
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                    style={{ width: `${balance.cpuScore}%` }}
                  />
                </div>
              </div>
            )}

            {balance.gpuScore !== null && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Відеокарта (GPU)</span>
                  <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {balance.gpuScore} / 100
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-cyan-500 transition-all duration-300"
                    style={{ width: `${balance.gpuScore}%` }}
                  />
                </div>
              </div>
            )}

            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {balance.message}
              {balance.deltaPercent !== null && (
                <span className="ml-1 font-semibold tabular-nums">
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
