import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Cpu,
  Gamepad2,
  Monitor,
  SlidersHorizontal,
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
    description: 'Пріоритет на відеокарту та збалансований процесор для стабільного FPS.',
    weights: 'Прод. 60% · Ціна 25% · Рейт. 15%',
    icon: Gamepad2,
  },
  {
    value: 'WORKSTATION',
    title: BUILD_PURPOSE_LABELS_UK.WORKSTATION,
    description: 'Багатоядерний процесор, великий обсяг ОЗП і швидкий NVMe для рендерингу й коду.',
    weights: 'Прод. 55% · Ціна 25% · Рейт. 20%',
    icon: Briefcase,
  },
  {
    value: 'OFFICE',
    title: BUILD_PURPOSE_LABELS_UK.OFFICE,
    description: 'Надійна й енергоефективна система для офісних задач і навчання з iGPU.',
    weights: 'Ціна 50% · Прод. 30% · Рейт. 20%',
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
          minimumBudget:
            typeof details?.minimumBudget === 'number' ? details.minimumBudget : undefined,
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
              className="text-sm font-medium text-[var(--text-primary)]"
            >
              Цільовий бюджет
            </label>
            <span className="font-mono text-lg font-semibold tabular-nums text-[var(--accent-text)]">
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
            className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[var(--bg-subtle)] accent-[var(--accent)]"
            aria-label="Слайдер цільового бюджету"
          />

          <div className="mt-2 flex items-center justify-between font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
            <span>15 000 ₴</span>
            <span>90 000 ₴</span>
            <span>180 000 ₴</span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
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
              helperText="Точна сума в гривнях (₴)"
            />
            <div className="flex flex-wrap items-start gap-2">
              {BUDGET_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setBudget(preset);
                    setError(null);
                  }}
                  className={`h-10 rounded-lg border px-3 font-mono text-xs font-medium tabular-nums transition-colors duration-150 cursor-pointer ${
                    budget === preset
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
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
          <p className="mb-3 text-sm font-medium text-[var(--text-primary)]">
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
                  className={`flex flex-col items-start rounded-xl border p-4 text-left transition-[border-color,background-color] duration-150 ease-[var(--ease-riglab)] cursor-pointer ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-raised)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.5} />
                  </div>
                  <span className="mt-3 text-sm font-medium text-[var(--text-primary)]">
                    {option.title}
                  </span>
                  <p className="mt-1 flex-1 text-xs leading-5 text-[var(--text-secondary)]">
                    {option.description}
                  </p>
                  <span className="mt-3 w-full border-t border-[var(--border-hairline)] pt-2 font-mono text-xs leading-4 tabular-nums text-[var(--text-muted)]">
                    {option.weights}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Platform preference */}
        <div>
          <p className="mb-3 flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
            <Cpu className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} />
            Платформа процесора
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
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
                  className={`rounded-lg border px-3 py-2 text-left transition-colors duration-150 cursor-pointer ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="text-sm font-medium">{opt.label}</div>
                  <div className="mt-0.5 text-xs leading-4 text-[var(--text-muted)]">
                    {opt.hint}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] p-4 text-sm">
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--danger)]"
                strokeWidth={1.5}
              />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-[var(--danger)]">
                  {error.code === 'INSUFFICIENT_BUDGET'
                    ? 'Недостатньо бюджету для повної сумісної збірки'
                    : 'Не вдалося виконати автопідбір'}
                </p>
                <p className="mt-1 text-xs leading-5 text-[var(--text-primary)]">{error.message}</p>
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
        <div className="flex flex-col gap-3 border-t border-[var(--border-hairline)] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-xs leading-4 text-[var(--text-muted)]">
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-[var(--positive)]"
              strokeWidth={1.5}
            />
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
              leftIcon={<SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} />}
            >
              Підібрати конфігурацію
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
