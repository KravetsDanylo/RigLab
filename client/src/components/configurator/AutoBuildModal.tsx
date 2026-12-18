import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Briefcase,
  Cpu,
  Gamepad2,
  Monitor,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  BUILD_PURPOSE_LABELS_UK,
  type AutoBuildPurpose,
  type PlatformPreference,
} from '@riglab/shared';
import { configuratorApi } from '../../services/api';
import { ApiClientError } from '../../services/apiClient';
import { useConfiguratorStore } from '../../store/configuratorStore';
import { useToastStore } from '../../store/toastStore';
import { formatUah } from '../../utils/formatters';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';

interface AutoBuildModalProps {
  open: boolean;
  onClose: () => void;
}

const BUDGET_PRESETS = [25000, 45000, 75000, 120000] as const;

const PURPOSE_OPTIONS: {
  value: AutoBuildPurpose;
  title: string;
  description: string;
  weights: string;
  icon: typeof Gamepad2;
}[] = [
  {
    value: 'GAMING',
    title: BUILD_PURPOSE_LABELS_UK.GAMING,
    description: 'Пріоритет на відеокарту та збалансований процесор для максимального FPS.',
    weights: 'Продуктивність 60% · Ціна 25% · Рейтинг 15%',
    icon: Gamepad2,
  },
  {
    value: 'WORKSTATION',
    title: BUILD_PURPOSE_LABELS_UK.WORKSTATION,
    description: 'Багатоядерний процесор, великий обсяг ОЗП і швидкий NVMe для рендерингу й коду.',
    weights: 'Продуктивність 55% · Ціна 25% · Рейтинг 20%',
    icon: Briefcase,
  },
  {
    value: 'OFFICE',
    title: BUILD_PURPOSE_LABELS_UK.OFFICE,
    description: 'Надійна та енергоефективна система для офісних задач і навчання з можливістю iGPU.',
    weights: 'Ціна 50% · Продуктивність 30% · Рейтинг 20%',
    icon: Monitor,
  },
];

const PLATFORM_OPTIONS: { value: PlatformPreference; label: string; hint: string }[] = [
  { value: 'ANY', label: 'Будь-яка', hint: 'Оптимальний вибір за критерієм' },
  { value: 'AMD', label: 'AMD', hint: 'Платформи AM4 / AM5' },
  { value: 'INTEL', label: 'Intel', hint: 'Платформа LGA1700' },
];

export function AutoBuildModal({ open, onClose }: AutoBuildModalProps) {
  const setAllSlots = useConfiguratorStore((s) => s.setAllSlots);
  const pushToast = useToastStore((s) => s.push);

  const [budget, setBudget] = useState<number>(45000);
  const [purpose, setPurpose] = useState<AutoBuildPurpose>('GAMING');
  const [platform, setPlatform] = useState<PlatformPreference>('ANY');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{
    code?: string;
    message: string;
    minimumBudget?: number;
  } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await configuratorApi.autoBuild({
        budget: Math.round(budget),
        purpose,
        platform,
      });

      const result = res.data;
      setAllSlots(result.slots, result.validation, {
        purpose: result.purpose,
        requestedBudget: result.requestedBudget,
        totalPrice: result.totalPrice,
        remainingBudget: result.remainingBudget,
        overallScore: result.overallScore,
        explanation: result.explanation,
      });

      pushToast(
        `Згенеровано збірку «${BUILD_PURPOSE_LABELS_UK[result.purpose]}» за ${formatUah(result.totalPrice)}`,
        'success',
      );
      onClose();
    } catch (err: unknown) {
      if (err instanceof ApiClientError) {
        const details = err.details as { minimumBudget?: number } | undefined;
        setError({
          code: err.code,
          message: err.message,
          minimumBudget: typeof details?.minimumBudget === 'number' ? details.minimumBudget : undefined,
        });
      } else {
        setError({
          message: err instanceof Error ? err.message : 'Не вдалося виконати автопідбір',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Автопідбір ПК під бюджет"
      subtitle="Багатокритеріальна оптимізація конфігурації з гарантованою перевіркою усіх 8 правил сумісності"
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Budget section */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="autobuild-budget"
              className="text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              Цільовий бюджет
            </label>
            <span className="text-lg font-extrabold tabular-nums text-indigo-600 dark:text-indigo-400">
              {formatUah(budget)}
            </span>
          </div>

          <input
            type="range"
            min={15000}
            max={180000}
            step={1000}
            value={Math.min(180000, Math.max(15000, budget))}
            onChange={(e) => {
              setBudget(Number(e.target.value));
              setError(null);
            }}
            className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600 dark:bg-slate-700"
            aria-label="Слайдер цільового бюджету"
          />

          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>15 000 ₴</span>
            <span>90 000 ₴</span>
            <span>180 000 ₴</span>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              id="autobuild-budget"
              type="number"
              min={10000}
              max={500000}
              step={500}
              value={budget}
              onChange={(e) => {
                const parsed = Number(e.target.value);
                if (!Number.isNaN(parsed)) {
                  setBudget(parsed);
                  setError(null);
                }
              }}
              helperText="Введіть точну суму в гривнях (₴)"
            />
            <div className="flex flex-wrap items-start gap-1.5 pt-0.5">
              {BUDGET_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setBudget(preset);
                    setError(null);
                  }}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                    budget === preset
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {formatUah(preset)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Purpose section */}
        <div>
          <p className="mb-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Сценарій використання
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {PURPOSE_OPTIONS.map((option) => {
              const Icon = option.icon;
              const active = purpose === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setPurpose(option.value);
                    setError(null);
                  }}
                  className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/40'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {option.title}
                  </span>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {option.description}
                  </p>
                  <Badge tone={active ? 'indigo' : 'neutral'} className="mt-2.5 text-[10px]">
                    {option.weights}
                  </Badge>
                </button>
              );
            })}
          </div>
        </div>

        {/* Platform preference */}
        <div>
          <p className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Cpu className="h-4 w-4 text-indigo-500" />
            Платформа процесора
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {PLATFORM_OPTIONS.map((opt) => {
              const active = platform === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setPlatform(opt.value);
                    setError(null);
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-200'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="text-sm font-semibold">{opt.label}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {opt.hint}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="flex-1">
                <p className="font-semibold">
                  {error.code === 'INSUFFICIENT_BUDGET'
                    ? 'Недостатньо бюджету для повної сумісної збірки'
                    : 'Не вдалося виконати автопідбір'}
                </p>
                <p className="mt-1 text-xs leading-relaxed">{error.message}</p>
                {error.minimumBudget !== undefined && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="mt-3"
                    onClick={() => {
                      setBudget(error.minimumBudget!);
                      setError(null);
                    }}
                  >
                    Встановити мінімальний бюджет ({formatUah(error.minimumBudget)})
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Info footer */}
        <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
            Використовується лише наявний товар на складі
          </p>
          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Скасувати
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={loading}
              leftIcon={<Wand2 className="h-4 w-4" />}
            >
              Підібрати конфігурацію
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
