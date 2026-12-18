import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Search,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CATEGORY_LABELS_UK,
  type CategorySlug,
  type CompatibleCandidateDto,
} from '@riglab/shared';
import { configuratorApi } from '../../services/api';
import { slotsToIdMap, useConfiguratorStore } from '../../store/configuratorStore';
import { useToastStore } from '../../store/toastStore';
import { EmptyState } from '../common/EmptyState';
import { ProductCard } from '../common/ProductCard';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';
import { ProductCardSkeleton } from '../ui/Skeleton';

interface SlotPickerModalProps {
  slot: CategorySlug | null;
  onClose: () => void;
}

type SortMode = 'recommended' | 'price_asc' | 'price_desc' | 'performance';

export function SlotPickerModal({ slot, onClose }: SlotPickerModalProps) {
  const slots = useConfiguratorStore((s) => s.slots);
  const setSlot = useConfiguratorStore((s) => s.setSlot);
  const pushToast = useToastStore((s) => s.push);

  const [onlyCompatible, setOnlyCompatible] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('recommended');
  const [candidates, setCandidates] = useState<CompatibleCandidateDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slot) return;
    setSearch('');
    setDebouncedSearch('');
    setOnlyCompatible(true);
    setSortMode('recommended');
  }, [slot]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const currentSlotsMap = useMemo(() => slotsToIdMap(slots), [slots]);
  const otherSlotsCount = useMemo(() => {
    if (!slot) return 0;
    return Object.keys(currentSlotsMap).filter((k) => k !== slot).length;
  }, [currentSlotsMap, slot]);

  useEffect(() => {
    if (!slot) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    configuratorApi
      .getCompatible({
        targetSlot: slot,
        currentSlots: currentSlotsMap,
        onlyCompatible,
        search: debouncedSearch || undefined,
      })
      .then((res) => {
        if (!cancelled) {
          setCandidates(res.data);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Не вдалося завантажити комплектуючі');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [slot, currentSlotsMap, onlyCompatible, debouncedSearch]);

  const sortedCandidates = useMemo(() => {
    const list = [...candidates];
    if (sortMode === 'price_asc') {
      list.sort((a, b) => a.product.price - b.product.price);
    } else if (sortMode === 'price_desc') {
      list.sort((a, b) => b.product.price - a.product.price);
    } else if (sortMode === 'performance') {
      list.sort((a, b) => b.product.performanceScore - a.product.performanceScore);
    }
    return list;
  }, [candidates, sortMode]);

  const currentSelectedId = slot ? slots[slot]?.id : undefined;

  const handleSelect = (candidate: CompatibleCandidateDto) => {
    if (!slot) return;
    setSlot(slot, candidate.product);
    if (candidate.isCompatible) {
      pushToast(`«${candidate.product.name}» додано у слот «${CATEGORY_LABELS_UK[slot]}»`, 'success');
    } else {
      pushToast(
        `«${candidate.product.name}» встановлено — перевірте зауваження щодо сумісності`,
        'warning',
      );
    }
    onClose();
  };

  return (
    <Modal
      open={slot !== null}
      onClose={onClose}
      title={slot ? `Вибір комплектуючого: ${CATEGORY_LABELS_UK[slot]}` : ''}
      subtitle={
        otherSlotsCount > 0
          ? `Перевірка сумісності відносно ${otherSlotsCount} обраних компонентів збірки`
          : 'Оберіть модель із каталогу RigLab'
      }
      maxWidthClass="max-w-5xl"
    >
      <div className="space-y-4">
        {/* Filter bar */}
        <div className="flex flex-col gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Пошук за назвою, брендом або SKU"
              leftIcon={<Search className="h-4 w-4" strokeWidth={1.5} />}
              aria-label="Пошук комплектуючого для слота"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
            <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-medium text-[var(--text-primary)] select-none">
              <input
                type="checkbox"
                checked={onlyCompatible}
                onChange={(e) => setOnlyCompatible(e.target.checked)}
                className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent)]"
              />
              <span>Лише сумісні</span>
            </label>

            <div className="w-full sm:w-48">
              <Select
                aria-label="Сортування кандидатів"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
              >
                <option value="recommended">Рекомендовані</option>
                <option value="price_asc">Спочатку дешевші</option>
                <option value="price_desc">Спочатку дорожчі</option>
                <option value="performance">За продуктивністю</option>
              </Select>
            </div>
          </div>
        </div>

        {/* Summary row */}
        {!loading && !error && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs leading-4 text-[var(--text-secondary)]">
            <span>
              Знайдено моделей:{' '}
              <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                {sortedCandidates.length}
              </span>
            </span>
            {onlyCompatible && otherSlotsCount > 0 && (
              <Badge tone="emerald" dot>
                Показано лише сумісні позиції
              </Badge>
            )}
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <ProductCardSkeleton key={idx} />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            icon={<ShieldAlert className="h-5 w-5" strokeWidth={1.5} />}
            title="Помилка завантаження"
            description={error}
          />
        ) : sortedCandidates.length === 0 ? (
          <EmptyState
            icon={<SlidersHorizontal className="h-5 w-5" strokeWidth={1.5} />}
            title="Підходящих комплектуючих не знайдено"
            description={
              onlyCompatible
                ? 'Увімкнено фільтр «Лише сумісні». Спробуйте вимкнути його, щоб побачити причини конфліктів, або змініть пошуковий запит.'
                : 'За вашим запитом не знайдено жодної моделі у цій категорії.'
            }
            action={
              onlyCompatible ? (
                <Button variant="outline" onClick={() => setOnlyCompatible(false)}>
                  Показати всі моделі категорії
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sortedCandidates.map((candidate) => {
              const isSelected = candidate.product.id === currentSelectedId;
              const errors = candidate.issues.filter((i) => i.severity === 'ERROR');
              const warnings = candidate.issues.filter((i) => i.severity === 'WARNING');

              const compatibilityNote =
                errors.length > 0 ? (
                  <div className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] p-3 text-xs leading-5">
                    <div className="flex items-center gap-2 font-medium text-[var(--danger)]">
                      <ShieldAlert className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                      <span>
                        Несумісно (
                        <span className="font-mono">
                          {errors.map((e) => e.ruleCode).join(', ')}
                        </span>
                        )
                      </span>
                    </div>
                    <p className="mt-1 text-[var(--text-primary)]">{errors[0]!.message}</p>
                  </div>
                ) : warnings.length > 0 ? (
                  <div className="rounded-lg border border-[var(--warning-border)] bg-[var(--warning-soft)] p-3 text-xs leading-5">
                    <div className="flex items-center gap-2 font-medium text-[var(--warning)]">
                      <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                      <span>
                        Попередження (
                        <span className="font-mono">
                          {warnings.map((w) => w.ruleCode).join(', ')}
                        </span>
                        )
                      </span>
                    </div>
                    <p className="mt-1 text-[var(--text-primary)]">{warnings[0]!.message}</p>
                  </div>
                ) : otherSlotsCount > 0 ? (
                  <div className="flex items-center gap-2 rounded-lg border border-[var(--positive-border)] bg-[var(--positive-soft)] px-3 py-2 text-xs leading-4 font-medium text-[var(--positive)]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    <span>Сумісно з поточною збіркою</span>
                  </div>
                ) : null;

              return (
                <ProductCard
                  key={candidate.product.id}
                  product={candidate.product}
                  compact
                  compatibilityNote={compatibilityNote}
                  customAction={
                    <Button
                      variant={
                        isSelected
                          ? 'secondary'
                          : candidate.isCompatible
                            ? 'primary'
                            : 'outline'
                      }
                      size="sm"
                      onClick={() => handleSelect(candidate)}
                      leftIcon={
                        isSelected ? <Check className="h-4 w-4" strokeWidth={1.75} /> : undefined
                      }
                      className="w-full"
                    >
                      {isSelected
                        ? 'Встановлено у збірці'
                        : candidate.isCompatible
                          ? 'Обрати у збірку'
                          : 'Обрати (є конфлікт)'}
                    </Button>
                  }
                />
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}
