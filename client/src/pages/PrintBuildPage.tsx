import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Lock,
  RefreshCw,
  Wrench,
} from 'lucide-react';
import {
  ASSEMBLY_FEE_UAH,
  BUILD_PURPOSE_LABELS_UK,
  CATEGORY_LABELS_UK,
  CATEGORY_SLUGS,
  PSU_BASE_WATTS,
  PSU_RESERVE_FACTOR,
  type BalanceStatus,
  type BuildPurpose,
  type BuildValidationResultDto,
  type CaseSpecs,
  type CategorySlug,
  type CompatibilityIssueDto,
  type CompatibilityRuleCode,
  type CoolerSpecs,
  type CpuSpecs,
  type GpuSpecs,
  type MotherboardSpecs,
  type ProductDto,
  type PsuSpecs,
  type RamSpecs,
  type SavedBuildDto,
  type StorageSpecs,
} from '@riglab/shared';
import { EmptyState } from '../components/common/EmptyState';
import { PriceDisplay } from '../components/common/PriceDisplay';
import { SpecBadge } from '../components/common/SpecBadge';
import { StatusBadge } from '../components/common/StatusBadge';
import { PrintDocumentLayout } from '../components/print/PrintDocumentLayout';
import { Badge, type BadgeTone } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { buildsApi, configuratorApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import {
  slotsToIdMap,
  useConfiguratorStore,
  type ConfiguratorSlots,
} from '../store/configuratorStore';
import { formatDateUk, formatUah, getKeySpecBadges } from '../utils/formatters';

type RuleCheckStatus = 'PASS' | 'WARNING' | 'ERROR' | 'SKIPPED';

interface CompatibilityRuleRow {
  code: string;
  name: string;
  status: RuleCheckStatus;
  details: string;
  recommendations: string[];
}

const RULE_STATUS_BADGE: Record<RuleCheckStatus, { label: string; tone: BadgeTone }> = {
  PASS: { label: 'Пройдено', tone: 'emerald' },
  WARNING: { label: 'Попередження', tone: 'amber' },
  ERROR: { label: 'Конфлікт', tone: 'rose' },
  SKIPPED: { label: 'Не перевірялось', tone: 'neutral' },
};

const BALANCE_META: Record<BalanceStatus, { label: string; tone: BadgeTone }> = {
  BALANCED: { label: 'Збалансовано', tone: 'emerald' },
  SLIGHT_BOTTLENECK: { label: 'Незначний дисбаланс', tone: 'amber' },
  BOTTLENECK: { label: 'Вузьке місце', tone: 'rose' },
  INCOMPLETE: { label: 'Неповна пара', tone: 'neutral' },
};

function buildCompatibilityRuleRows(
  slots: ConfiguratorSlots,
  validation: BuildValidationResultDto | null,
): CompatibilityRuleRow[] {
  const issues = validation?.issues ?? [];
  const byRule = (codes: CompatibilityRuleCode[]): CompatibilityIssueDto[] =>
    issues.filter((issue) => codes.includes(issue.ruleCode));

  const resolveStatus = (
    ruleIssues: CompatibilityIssueDto[],
    isApplicable: boolean,
  ): RuleCheckStatus => {
    if (ruleIssues.some((i) => i.severity === 'ERROR')) return 'ERROR';
    if (ruleIssues.some((i) => i.severity === 'WARNING')) return 'WARNING';
    return isApplicable ? 'PASS' : 'SKIPPED';
  };

  const cpu = slots.cpu;
  const mb = slots.motherboard;
  const gpu = slots.gpu;
  const ram = slots.ram;
  const storage = slots.storage;
  const psu = slots.psu;
  const pcCase = slots.case;
  const cooler = slots.cooler;

  const cpuSpecs = cpu ? (cpu.specs as CpuSpecs) : null;
  const mbSpecs = mb ? (mb.specs as MotherboardSpecs) : null;
  const gpuSpecs = gpu ? (gpu.specs as GpuSpecs) : null;
  const ramSpecs = ram ? (ram.specs as RamSpecs) : null;
  const storageSpecs = storage ? (storage.specs as StorageSpecs) : null;
  const psuSpecs = psu ? (psu.specs as PsuSpecs) : null;
  const caseSpecs = pcCase ? (pcCase.specs as CaseSpecs) : null;
  const coolerSpecs = cooler ? (cooler.specs as CoolerSpecs) : null;

  const makeRow = (
    code: string,
    name: string,
    codes: CompatibilityRuleCode[],
    isApplicable: boolean,
    passSummary: string,
    skipSummary: string,
  ): CompatibilityRuleRow => {
    const ruleIssues = byRule(codes);
    const status = resolveStatus(ruleIssues, isApplicable);
    if (ruleIssues.length > 0) {
      return {
        code,
        name,
        status,
        details: ruleIssues.map((i) => i.message).join(' '),
        recommendations: ruleIssues.map((i) => i.recommendation),
      };
    }
    return {
      code,
      name,
      status,
      details: isApplicable ? passSummary : skipSummary,
      recommendations: [],
    };
  };

  // R6 pass summary
  const r6Parts: string[] = [];
  if (coolerSpecs && cpuSpecs && cpu) {
    r6Parts.push(`сокет ${cpuSpecs.socket}, TDP ${coolerSpecs.maxTdpWatts} Вт ≥ ${cpu.tdpWatts} Вт`);
  }
  if (coolerSpecs && caseSpecs) {
    if (coolerSpecs.coolerType === 'Liquid') {
      const rad = coolerSpecs.radiatorMm ?? 240;
      r6Parts.push(`радіатор СРО ${rad} мм ≤ ${caseSpecs.maxRadiatorMm} мм`);
    } else {
      r6Parts.push(`висота ${coolerSpecs.heightMm} мм ≤ ${caseSpecs.maxCoolerHeightMm} мм`);
    }
  }

  // R8 pass summary
  const r8Parts: string[] = [];
  if (psuSpecs && validation) {
    const loadText =
      validation.power.loadPercent !== null ? ` (завантаження ${validation.power.loadPercent}%)` : '';
    r8Parts.push(
      `БЖ ${psuSpecs.wattage} Вт ≥ рекомендованих ${validation.power.recommendedPsuWatts} Вт${loadText}`,
    );
  }
  if (cpuSpecs && !gpu && cpuSpecs.hasIntegratedGpu) {
    r8Parts.push('вивід відео забезпечено вбудованою графікою CPU');
  } else if (gpu) {
    r8Parts.push('дискретна відеокарта встановлена');
  }

  return [
    makeRow(
      'R1',
      'Сокет процесора та плати',
      ['R1'],
      Boolean(cpuSpecs && mbSpecs),
      cpuSpecs && mbSpecs ? `Збіг сокета: ${cpuSpecs.socket} = ${mbSpecs.socket}.` : '',
      'Не обрано процесор або материнську плату.',
    ),
    makeRow(
      'R2',
      'Тип оперативної пам’яті',
      ['R2'],
      Boolean(ramSpecs && (mbSpecs || cpuSpecs)),
      ramSpecs && mbSpecs
        ? `Збіг стандарту пам’яті: ${ramSpecs.memoryType} = ${mbSpecs.memoryType}.`
        : ramSpecs && cpuSpecs
          ? `Процесор підтримує ${cpuSpecs.memorySupport.join('/')} (обрано ${ramSpecs.memoryType}).`
          : '',
      'Не обрано оперативну пам’ять або плату/процесор.',
    ),
    makeRow(
      'R3',
      'Слоти та макс. обсяг ОЗП',
      ['R3'],
      Boolean(ramSpecs && mbSpecs),
      ramSpecs && mbSpecs
        ? `Модулі: ${ramSpecs.modules} / ${mbSpecs.ramSlots} слотів; обсяг: ${ramSpecs.capacityGb} / ${mbSpecs.maxRamGb} ГБ.`
        : '',
      'Не обрано оперативну пам’ять або материнську плату.',
    ),
    makeRow(
      'R4',
      'Форм-фактор плати та корпусу',
      ['R4'],
      Boolean(mbSpecs && caseSpecs),
      mbSpecs && caseSpecs
        ? `Корпус підтримує ${mbSpecs.formFactor} (${caseSpecs.supportedFormFactors.join(', ')}).`
        : '',
      'Не обрано материнську плату або корпус.',
    ),
    makeRow(
      'R5',
      'Довжина відеокарти в корпусі',
      ['R5'],
      Boolean(gpuSpecs && caseSpecs),
      gpuSpecs && caseSpecs
        ? `Довжина GPU ${gpuSpecs.lengthMm} мм ≤ ліміту корпусу ${caseSpecs.maxGpuLengthMm} мм.`
        : '',
      'Не обрано відеокарту або корпус.',
    ),
    makeRow(
      'R6',
      'Охолодження: сокет, TDP, габарити',
      ['R6'],
      Boolean(coolerSpecs && (cpuSpecs || caseSpecs)),
      r6Parts.length > 0 ? `Відповідає вимогам: ${r6Parts.join('; ')}.` : '',
      'Не обрано систему охолодження або CPU/корпус.',
    ),
    makeRow(
      'R7',
      'Інтерфейс накопичувача та порти',
      ['R7'],
      Boolean(storageSpecs && mbSpecs),
      storageSpecs && mbSpecs
        ? storageSpecs.interface === 'NVMe_M2'
          ? `NVMe M.2 сумісний (на платі ${mbSpecs.m2Slots} слот(ів) M.2).`
          : `SATA III сумісний (на платі ${mbSpecs.sataPorts} порт(ів) SATA).`
        : '',
      'Не обрано накопичувач або материнську плату.',
    ),
    makeRow(
      'R8',
      'Потужність БЖ та відеовивід',
      ['R8', 'R8_IGPU'],
      Boolean(psuSpecs || (cpuSpecs && !gpu)),
      r8Parts.length > 0 ? `${r8Parts.join('; ')}.` : '',
      'Не обрано блок живлення.',
    ),
  ];
}

export function PrintBuildPage() {
  const { id } = useParams<{ id?: string }>();
  const token = useAuthStore((s) => s.token);

  const storeSlots = useConfiguratorStore((s) => s.slots);
  const storeValidation = useConfiguratorStore((s) => s.validation);
  const autoBuildInfo = useConfiguratorStore((s) => s.autoBuildInfo);

  const [savedBuild, setSavedBuild] = useState<SavedBuildDto | null>(null);
  const [resolvedSlots, setResolvedSlots] = useState<ConfiguratorSlots>(id ? {} : storeSlots);
  const [validation, setValidation] = useState<BuildValidationResultDto | null>(
    id ? null : storeValidation,
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);

    // Mode 1: Saved build from DB (/print/build/:id)
    if (id) {
      if (!token) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const buildRes = await buildsApi.getById(id, token);
        const build = buildRes.data;
        setSavedBuild(build);

        const nextSlots: ConfiguratorSlots = {};
        for (const item of build.items) {
          nextSlots[item.slot] = item.product;
        }
        setResolvedSlots(nextSlots);

        const idMap = slotsToIdMap(nextSlots);
        if (Object.keys(idMap).length > 0) {
          const valRes = await configuratorApi.validate(idMap);
          setValidation(valRes.data);
        } else {
          setValidation(null);
        }
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : 'Не вдалося завантажити збережену конфігурацію.',
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    // Mode 2: Current configurator build (/print/build)
    setSavedBuild(null);
    setResolvedSlots(storeSlots);
    const idMap = slotsToIdMap(storeSlots);

    if (Object.keys(idMap).length === 0) {
      setValidation(null);
      setLoading(false);
      return;
    }

    if (storeValidation) {
      setValidation(storeValidation);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const valRes = await configuratorApi.validate(idMap);
      setValidation(valRes.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Не вдалося виконати перевірку сумісності.');
    } finally {
      setLoading(false);
    }
  }, [id, token, storeSlots, storeValidation]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectedEntries = useMemo(
    () =>
      CATEGORY_SLUGS.map((slug) => ({
        slug,
        product: resolvedSlots[slug] ?? null,
      })).filter((entry): entry is { slug: CategorySlug; product: ProductDto } =>
        Boolean(entry.product),
      ),
    [resolvedSlots],
  );

  const missingSlots = useMemo(
    () => CATEGORY_SLUGS.filter((slug) => !resolvedSlots[slug]),
    [resolvedSlots],
  );

  const ruleRows = useMemo(
    () => buildCompatibilityRuleRows(resolvedSlots, validation),
    [resolvedSlots, validation],
  );

  // Guard: saved build requires authentication
  if (id && !token) {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState
          icon={<Lock className="h-5 w-5" strokeWidth={1.5} />}
          title="Потрібна авторизація"
          description="Щоб переглянути та роздрукувати збережену конфігурацію ПК, увійдіть у свій обліковий запис."
          action={
            <Link to={`/auth?redirect=${encodeURIComponent(`/print/build/${id}`)}`}>
              <Button variant="primary">Увійти в акаунт</Button>
            </Link>
          }
        />
      </div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <div className="mx-auto max-w-[210mm] space-y-4">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Card padding="lg" className="space-y-4">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-40 w-full" />
        </Card>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState
          icon={<AlertCircle className="h-5 w-5 text-[var(--danger)]" strokeWidth={1.5} />}
          title="Не вдалося сформувати специфікацію"
          description={error}
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                variant="primary"
                onClick={() => void loadData()}
                leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.5} />}
              >
                Спробувати ще раз
              </Button>
              <Link to={id ? '/profile' : '/configurator'}>
                <Button variant="outline">{id ? 'До кабінету' : 'До конфігуратора'}</Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  // Empty build state
  if (selectedEntries.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState
          icon={<Wrench className="h-5 w-5" strokeWidth={1.5} />}
          title="Конфігурація ПК порожня"
          description="Оберіть комплектуючі в інтерактивному конфігураторі або скористайтеся автопідбором, щоб сформувати друковану специфікацію A4."
          action={
            <Link to="/configurator">
              <Button variant="primary">Перейти до конфігуратора</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const totalPrice =
    validation?.totalPrice ?? selectedEntries.reduce((sum, entry) => sum + entry.product.price, 0);
  const buildName = savedBuild?.name ?? 'Поточна конфігурація ПК';
  const buildPurpose: BuildPurpose = savedBuild?.purpose ?? autoBuildInfo?.purpose ?? 'CUSTOM';
  const documentCode = savedBuild
    ? `SPEC-${savedBuild.id.slice(0, 8).toUpperCase()}`
    : 'ПОТОЧНА ЗБІРКА';
  const power = validation?.power ?? null;
  const balance = validation?.balance ?? null;
  const breakdownEntries = power
    ? (Object.entries(power.breakdown) as [CategorySlug, number][]).filter(([, w]) => w > 0)
    : [];

  return (
    <PrintDocumentLayout
      pageTitle={`RigLab — Специфікація «${buildName}»`}
      documentTitle="Специфікація конфігурації ПК"
      documentSubtitle={buildName}
      documentCode={documentCode}
      generatedAt={savedBuild?.updatedAt}
      headerRightExtra={
        validation ? <StatusBadge kind="compatibility" status={validation.status} /> : null
      }
      backTo={id ? '/profile' : '/configurator'}
      backLabel={id ? 'До кабінету' : 'До конфігуратора'}
      footerNote="Специфікація сформована в ІС «RigLab». Ціни та складська наявність актуальні на момент формування документа."
    >
      {/* Metadata Strip */}
      <section className="print-avoid-break grid grid-cols-2 gap-3 rounded-lg border border-[#cbd5e1] bg-[#f8fafc] p-3.5 sm:grid-cols-4">
        <div>
          <p className="text-[11px] leading-4 text-[#475569]">Назва збірки</p>
          <p className="mt-0.5 text-xs leading-5 font-semibold text-[#11161f]">{buildName}</p>
        </div>
        <div>
          <p className="text-[11px] leading-4 text-[#475569]">Призначення</p>
          <p className="mt-0.5 text-xs leading-5 font-medium text-[#11161f]">
            {BUILD_PURPOSE_LABELS_UK[buildPurpose]}
          </p>
        </div>
        <div>
          <p className="text-[11px] leading-4 text-[#475569]">Заповнення слотів</p>
          <p className="mt-0.5 font-mono text-xs leading-5 font-semibold tabular-nums text-[#11161f]">
            {selectedEntries.length} з {CATEGORY_SLUGS.length}
          </p>
        </div>
        <div>
          <p className="text-[11px] leading-4 text-[#475569]">
            {savedBuild ? 'Дата збереження' : 'Вартість комплектуючих'}
          </p>
          <p className="mt-0.5 font-mono text-xs leading-5 font-semibold tabular-nums text-[#11161f]">
            {savedBuild ? formatDateUk(savedBuild.createdAt) : formatUah(totalPrice)}
          </p>
        </div>
      </section>

      {/* Section 1: Components Specification Table */}
      <section className="space-y-2">
        <h2 className="print-section-title text-sm font-semibold text-[#11161f]">
          1. Перелік обраних комплектуючих
        </h2>

        <div className="print-scroll-wrap overflow-x-auto">
          <table className="print-table min-w-[620px]">
            <thead>
              <tr>
                <th className="w-8 text-center">№</th>
                <th className="w-36">Категорія</th>
                <th>Комплектуюче та ключові характеристики</th>
                <th className="w-28">Артикул (SKU)</th>
                <th className="w-16 text-right">TDP</th>
                <th className="w-28 text-right">Ціна</th>
              </tr>
            </thead>
            <tbody>
              {selectedEntries.map(({ slug, product }, idx) => {
                const badges = getKeySpecBadges(product);
                return (
                  <tr key={slug}>
                    <td className="text-center font-mono text-xs tabular-nums text-[#475569]">
                      {idx + 1}
                    </td>
                    <td className="text-xs font-medium text-[#334155]">
                      {CATEGORY_LABELS_UK[slug]}
                    </td>
                    <td>
                      <div className="text-xs leading-4 font-semibold text-[#11161f]">
                        {product.name}
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {badges.map((badgeLabel) => (
                          <SpecBadge key={badgeLabel} label={badgeLabel} />
                        ))}
                      </div>
                    </td>
                    <td className="font-mono text-[11px] whitespace-nowrap text-[#475569]">
                      {product.sku}
                    </td>
                    <td className="text-right font-mono text-xs tabular-nums whitespace-nowrap text-[#334155]">
                      {product.tdpWatts > 0 ? `${product.tdpWatts} Вт` : '—'}
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <PriceDisplay amount={product.price} size="sm" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4} className="text-right text-xs text-[#334155]">
                  Разом за комплектуючі ({selectedEntries.length} поз.):
                </td>
                <td className="text-right font-mono text-xs tabular-nums whitespace-nowrap text-[#11161f]">
                  {power ? `${power.totalWatts} Вт` : '—'}
                </td>
                <td className="text-right whitespace-nowrap">
                  <PriceDisplay amount={totalPrice} size="md" />
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {missingSlots.length > 0 && (
          <p className="text-xs leading-4 text-[#475569]">
            <span className="font-medium text-[#334155]">Незаповнені слоти:</span>{' '}
            {missingSlots.map((slug) => CATEGORY_LABELS_UK[slug]).join(', ')}.
          </p>
        )}
      </section>

      {/* Section 2: Formal 8-Rule Compatibility Verification */}
      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="print-section-title text-sm font-semibold text-[#11161f]">
            2. Протокол перевірки сумісності (правила R1–R8)
          </h2>
          {validation && <StatusBadge kind="compatibility" status={validation.status} />}
        </div>

        <div className="print-scroll-wrap overflow-x-auto">
          <table className="print-table min-w-[580px]">
            <thead>
              <tr>
                <th className="w-12 text-center">Код</th>
                <th className="w-48">Критерій перевірки</th>
                <th className="w-32">Статус</th>
                <th>Результат та рекомендація</th>
              </tr>
            </thead>
            <tbody>
              {ruleRows.map((row) => {
                const meta = RULE_STATUS_BADGE[row.status];
                return (
                  <tr key={row.code}>
                    <td className="text-center font-mono text-xs font-semibold text-[#11161f]">
                      {row.code}
                    </td>
                    <td className="text-xs font-medium text-[#11161f]">{row.name}</td>
                    <td className="whitespace-nowrap">
                      <Badge tone={meta.tone} dot>
                        {meta.label}
                      </Badge>
                    </td>
                    <td className="text-xs leading-4 text-[#334155]">
                      <p>{row.details}</p>
                      {row.recommendations.length > 0 && (
                        <p className="mt-1 text-[11px] text-[#475569]">
                          <span className="font-semibold text-[#11161f]">Рекомендація:</span>{' '}
                          {row.recommendations.join(' ')}
                        </p>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Power Calculator & CPU/GPU Balance */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Power Summary */}
        <div className="print-card space-y-3 rounded-lg border border-[#cbd5e1] bg-[#ffffff] p-4">
          <div className="flex items-center justify-between gap-2 border-b border-[#e2e8f0] pb-2">
            <h2 className="print-section-title text-xs font-semibold tracking-[0.02em] text-[#11161f] uppercase">
              3. Розрахунок живлення (БЖ)
            </h2>
            {power && (
              <span className="font-mono text-xs font-semibold tabular-nums text-[#1e40af]">
                від {power.recommendedPsuWatts} Вт
              </span>
            )}
          </div>

          {power ? (
            <>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-md border border-[#e2e8f0] bg-[#f8fafc] p-2.5">
                  <div className="text-[11px] text-[#475569]">Пікове споживання (P_total)</div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#11161f]">
                    {power.totalWatts} Вт
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-[#475569]">
                    вкл. базу {PSU_BASE_WATTS} Вт
                  </div>
                </div>
                <div className="rounded-md border border-[#bfdbfe] bg-[#eff6ff] p-2.5">
                  <div className="text-[11px] text-[#1e40af]">Рекомендовано БЖ (P_req)</div>
                  <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#1e40af]">
                    {power.recommendedPsuWatts} Вт
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-[#1e40af]">
                    коеф. запасу × {PSU_RESERVE_FACTOR}
                  </div>
                </div>
              </div>

              {power.selectedPsuWatts !== null && power.loadPercent !== null ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#334155]">
                      Обраний БЖ ({power.selectedPsuWatts} Вт) — завантаження
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-[#11161f]">
                      {power.loadPercent}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#e2e8f0]">
                    <div
                      className={`h-full rounded-full ${
                        power.loadPercent <= 70
                          ? 'bg-[#15803d]'
                          : power.loadPercent <= 85
                            ? 'bg-[#b45309]'
                            : 'bg-[#b91c1c]'
                      }`}
                      style={{ width: `${Math.min(100, power.loadPercent)}%` }}
                    />
                  </div>
                </div>
              ) : (
                <p className="text-xs leading-4 text-[#475569]">
                  Блок живлення не обрано. Рекомендується модель потужністю від{' '}
                  <span className="font-mono font-semibold text-[#11161f]">
                    {power.recommendedPsuWatts} Вт
                  </span>
                  .
                </p>
              )}

              {breakdownEntries.length > 0 && (
                <div className="flex flex-wrap gap-1 border-t border-[#e2e8f0] pt-2">
                  {breakdownEntries.map(([slug, watts]) => (
                    <SpecBadge key={slug} label={`${CATEGORY_LABELS_UK[slug]}: ${watts} Вт`} />
                  ))}
                  <SpecBadge label={`База плати: ${power.baseWatts} Вт`} />
                </div>
              )}
            </>
          ) : (
            <p className="text-xs text-[#475569]">
              Недостатньо даних для розрахунку енергоспоживання.
            </p>
          )}
        </div>

        {/* Balance Summary */}
        <div className="print-card space-y-3 rounded-lg border border-[#cbd5e1] bg-[#ffffff] p-4">
          <div className="flex items-center justify-between gap-2 border-b border-[#e2e8f0] pb-2">
            <h2 className="print-section-title text-xs font-semibold tracking-[0.02em] text-[#11161f] uppercase">
              4. Індекс балансу CPU / GPU
            </h2>
            {balance && (
              <Badge tone={BALANCE_META[balance.status].tone} dot>
                {BALANCE_META[balance.status].label}
              </Badge>
            )}
          </div>

          {balance && (balance.cpuScore !== null || balance.gpuScore !== null) ? (
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-md border border-[#e2e8f0] bg-[#f8fafc] p-2">
                  <div className="text-[11px] text-[#475569]">Індекс CPU</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#11161f]">
                    {balance.cpuScore !== null ? `${balance.cpuScore}/100` : '—'}
                  </div>
                </div>
                <div className="rounded-md border border-[#e2e8f0] bg-[#f8fafc] p-2">
                  <div className="text-[11px] text-[#475569]">Індекс GPU</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#11161f]">
                    {balance.gpuScore !== null ? `${balance.gpuScore}/100` : '—'}
                  </div>
                </div>
                <div className="rounded-md border border-[#e2e8f0] bg-[#f8fafc] p-2">
                  <div className="text-[11px] text-[#475569]">Відхилення Δ</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#11161f]">
                    {balance.deltaPercent !== null ? `${balance.deltaPercent}%` : '—'}
                  </div>
                </div>
              </div>

              <p className="text-xs leading-5 text-[#334155]">{balance.message}</p>
            </div>
          ) : (
            <p className="text-xs leading-5 text-[#475569]">
              Для розрахунку індексу балансу CPU/GPU необхідно обрати процесор та відеокарту.
            </p>
          )}
        </div>
      </section>

      {/* Final Cost Summary */}
      <section className="print-avoid-break flex flex-col justify-between gap-4 rounded-lg border-2 border-[#11161f] bg-[#f8fafc] p-4 sm:flex-row sm:items-center">
        <div className="space-y-1 text-xs leading-5 text-[#334155]">
          <p className="font-semibold text-[#11161f]">
            Підсумкова вартість конфігурації ({selectedEntries.length} комплектуючих)
          </p>
          <p>
            Опційно з послугою професійної збірки та стрес-тестування (+{formatUah(ASSEMBLY_FEE_UAH)}
            ):{' '}
            <span className="font-mono font-semibold tabular-nums text-[#11161f]">
              {formatUah(totalPrice + ASSEMBLY_FEE_UAH)}
            </span>
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-[11px] font-medium text-[#475569] uppercase">Разом за комплектуючі</p>
          <PriceDisplay amount={totalPrice} size="xl" />
        </div>
      </section>
    </PrintDocumentLayout>
  );
}
