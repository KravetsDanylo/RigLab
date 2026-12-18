import {
  BUILD_PURPOSE_LABELS_UK,
  CATEGORY_LABELS_UK,
  CATEGORY_SLUGS,
  type AutoBuildPurpose,
  type AutoBuildRequestDto,
  type AutoBuildResultDto,
  type BuildValidationResultDto,
  type CategorySlug,
  type PlatformPreference,
} from '@riglab/shared';
import { checkCompatibilityIssues, validateBuild } from './compatibilityEngine.js';
import { calculatePower } from './powerCalculator.js';
import {
  getCaseSpecs,
  getCoolerSpecs,
  getCpuSpecs,
  getGpuSpecs,
  getMotherboardSpecs,
  getPsuSpecs,
  getRamSpecs,
  getStorageSpecs,
  type EngineBuildSlots,
  type EngineProduct,
} from './types.js';

export interface ScenarioWeights {
  perf: number;
  price: number;
  rating: number;
}

export const BUDGET_SHARES: Record<AutoBuildPurpose, Record<CategorySlug, number>> = {
  GAMING: {
    gpu: 0.36,
    cpu: 0.2,
    motherboard: 0.12,
    ram: 0.09,
    storage: 0.08,
    psu: 0.07,
    case: 0.05,
    cooler: 0.03,
  },
  WORKSTATION: {
    gpu: 0.24,
    cpu: 0.28,
    motherboard: 0.13,
    ram: 0.13,
    storage: 0.09,
    psu: 0.06,
    case: 0.04,
    cooler: 0.03,
  },
  OFFICE: {
    gpu: 0.0,
    cpu: 0.34,
    motherboard: 0.18,
    ram: 0.14,
    storage: 0.14,
    psu: 0.09,
    case: 0.07,
    cooler: 0.04,
  },
};

export const SCENARIO_WEIGHTS: Record<AutoBuildPurpose, ScenarioWeights> = {
  GAMING: { perf: 0.6, price: 0.25, rating: 0.15 },
  WORKSTATION: { perf: 0.55, price: 0.25, rating: 0.2 },
  OFFICE: { perf: 0.3, price: 0.5, rating: 0.2 },
};

const UPGRADE_PRIORITY: Record<AutoBuildPurpose, CategorySlug[]> = {
  GAMING: ['gpu', 'cpu', 'ram', 'storage', 'psu', 'cooler', 'case', 'motherboard'],
  WORKSTATION: ['cpu', 'ram', 'gpu', 'storage', 'cooler', 'psu', 'motherboard', 'case'],
  OFFICE: ['cpu', 'storage', 'ram', 'case', 'psu', 'cooler', 'motherboard'],
};

export class AutoBuildError extends Error {
  public readonly code: 'INSUFFICIENT_BUDGET' | 'INSUFFICIENT_CATALOG';
  public readonly minimumBudget?: number;

  constructor(
    code: 'INSUFFICIENT_BUDGET' | 'INSUFFICIENT_CATALOG',
    message: string,
    minimumBudget?: number,
  ) {
    super(message);
    this.name = 'AutoBuildError';
    this.code = code;
    this.minimumBudget = minimumBudget;
    Object.setPrototypeOf(this, AutoBuildError.prototype);
  }
}

export function calculateCandidateScore(
  candidate: EngineProduct,
  pool: EngineProduct[],
  weights: ScenarioWeights,
): number {
  if (pool.length === 0) {
    return 0;
  }

  let pMin = Infinity;
  let pMax = -Infinity;
  let cMin = Infinity;
  let cMax = -Infinity;

  for (const item of pool) {
    if (item.performanceScore < pMin) pMin = item.performanceScore;
    if (item.performanceScore > pMax) pMax = item.performanceScore;
    if (item.price < cMin) cMin = item.price;
    if (item.price > cMax) cMax = item.price;
  }

  const pNorm = pMax === pMin ? 1 : (candidate.performanceScore - pMin) / (pMax - pMin);
  const cNorm = cMax === cMin ? 0 : (candidate.price - cMin) / (cMax - cMin);
  const rNorm = Math.min(5, Math.max(0, candidate.rating)) / 5;

  return weights.perf * pNorm + weights.price * (1 - cNorm) + weights.rating * rNorm;
}

function compareScoredCandidates(
  a: { item: EngineProduct; score: number },
  b: { item: EngineProduct; score: number },
): number {
  if (Math.abs(b.score - a.score) > 1e-9) {
    return b.score - a.score;
  }
  if (b.item.performanceScore !== a.item.performanceScore) {
    return b.item.performanceScore - a.item.performanceScore;
  }
  if (a.item.price !== b.item.price) {
    return a.item.price - b.item.price;
  }
  return a.item.sku.localeCompare(b.item.sku);
}

function pickBestForQuota(
  pool: EngineProduct[],
  targetQuota: number,
  weights: ScenarioWeights,
): EngineProduct | null {
  if (pool.length === 0) {
    return null;
  }

  const upperBound = targetQuota * 1.25;
  const lowerBound = targetQuota * 0.55;

  let narrowed = pool.filter((item) => item.price >= lowerBound && item.price <= upperBound);
  if (narrowed.length === 0) {
    narrowed = pool.filter((item) => item.price <= upperBound);
  }
  if (narrowed.length === 0) {
    // Fallback to the cheapest available compatible option so budget rebalance can handle it
    const sortedByPrice = [...pool].sort((a, b) => a.price - b.price || b.performanceScore - a.performanceScore);
    return sortedByPrice[0] ?? null;
  }

  const scored = narrowed
    .map((item) => ({ item, score: calculateCandidateScore(item, narrowed, weights) }))
    .sort(compareScoredCandidates);

  return scored[0]?.item ?? null;
}

function isCaseCompatibleWith(
  pcCase: EngineProduct,
  motherboard: EngineProduct,
  gpu: EngineProduct | undefined,
  cooler: EngineProduct | undefined,
): boolean {
  const caseSpecs = getCaseSpecs(pcCase);
  const mbSpecs = getMotherboardSpecs(motherboard);

  if (!caseSpecs.supportedFormFactors.includes(mbSpecs.formFactor)) {
    return false;
  }
  if (gpu && getGpuSpecs(gpu).lengthMm > caseSpecs.maxGpuLengthMm) {
    return false;
  }
  if (cooler) {
    const coolerSpecs = getCoolerSpecs(cooler);
    if (coolerSpecs.coolerType === 'Air' && coolerSpecs.heightMm > caseSpecs.maxCoolerHeightMm) {
      return false;
    }
    if (coolerSpecs.coolerType === 'Liquid') {
      const radiatorMm = coolerSpecs.radiatorMm ?? 240;
      if (caseSpecs.maxRadiatorMm < radiatorMm) {
        return false;
      }
    }
  }
  return true;
}

function isRamCompatibleWithMb(ram: EngineProduct, mb: EngineProduct): boolean {
  const ramSpecs = getRamSpecs(ram);
  const mbSpecs = getMotherboardSpecs(mb);
  return (
    ramSpecs.memoryType === mbSpecs.memoryType &&
    ramSpecs.modules <= mbSpecs.ramSlots &&
    ramSpecs.capacityGb <= mbSpecs.maxRamGb
  );
}

function isStorageCompatibleWithMb(storage: EngineProduct, mb: EngineProduct): boolean {
  const stSpecs = getStorageSpecs(storage);
  const mbSpecs = getMotherboardSpecs(mb);
  return stSpecs.interface === 'NVMe_M2' ? mbSpecs.m2Slots >= 1 : mbSpecs.sataPorts >= 1;
}

function sumBuildPrice(slots: EngineBuildSlots): number {
  let total = 0;
  for (const slug of CATEGORY_SLUGS) {
    const item = slots[slug];
    if (item) {
      total += item.price;
    }
  }
  return total;
}

function hasBlockingErrors(slots: EngineBuildSlots): boolean {
  return checkCompatibilityIssues(slots).some((issue) => issue.severity === 'ERROR');
}

function buildForAnchorCpu(
  cpu: EngineProduct,
  pools: Record<CategorySlug, EngineProduct[]>,
  budget: number,
  purpose: AutoBuildPurpose,
  needsDiscreteGpu: boolean,
): EngineBuildSlots | null {
  const shares = BUDGET_SHARES[purpose];
  const weights = SCENARIO_WEIGHTS[purpose];
  const cpuSpecs = getCpuSpecs(cpu);

  // 1. Compatible motherboards that also have compatible RAM, Storage, and at least one Case
  const compatibleMbs = pools.motherboard.filter((mb) => {
    const mbSpecs = getMotherboardSpecs(mb);
    if (mbSpecs.socket !== cpuSpecs.socket) return false;
    const hasRam = pools.ram.some((ram) => isRamCompatibleWithMb(ram, mb));
    const hasStorage = pools.storage.some((st) => isStorageCompatibleWithMb(st, mb));
    const hasCase = pools.case.some((c) => isCaseCompatibleWith(c, mb, undefined, undefined));
    return hasRam && hasStorage && hasCase;
  });

  const motherboard = pickBestForQuota(compatibleMbs, budget * shares.motherboard, weights);
  if (!motherboard) return null;

  // 2. Compatible RAM
  const compatibleRams = pools.ram.filter((ram) => isRamCompatibleWithMb(ram, motherboard));
  const ram = pickBestForQuota(compatibleRams, budget * shares.ram, weights);
  if (!ram) return null;

  // 3. Compatible Storage
  const compatibleStorages = pools.storage.filter((st) => isStorageCompatibleWithMb(st, motherboard));
  const storage = pickBestForQuota(compatibleStorages, budget * shares.storage, weights);
  if (!storage) return null;

  // 4. GPU (if needed for scenario or CPU lacks iGPU)
  let gpu: EngineProduct | undefined;
  if (needsDiscreteGpu) {
    const compatibleGpus = pools.gpu.filter((candidateGpu) =>
      pools.case.some((c) => isCaseCompatibleWith(c, motherboard, candidateGpu, undefined)),
    );
    const gpuQuota = shares.gpu > 0 ? budget * shares.gpu : budget * 0.2;
    const pickedGpu = pickBestForQuota(compatibleGpus, gpuQuota, weights);
    if (!pickedGpu) return null;
    gpu = pickedGpu;
  }

  // 5. Compatible Cooler (socket match + fits in at least one case matching MB & GPU)
  const socketCoolers = pools.cooler.filter(
    (cooler) =>
      getCoolerSpecs(cooler).supportedSockets.includes(cpuSpecs.socket) &&
      pools.case.some((c) => isCaseCompatibleWith(c, motherboard, gpu, cooler)),
  );
  const tdpSafeCoolers = socketCoolers.filter(
    (cooler) => getCoolerSpecs(cooler).maxTdpWatts >= cpu.tdpWatts,
  );
  const coolerPool = tdpSafeCoolers.length > 0 ? tdpSafeCoolers : socketCoolers;
  const cooler = pickBestForQuota(coolerPool, budget * shares.cooler, weights);
  if (!cooler) return null;

  // 6. Compatible Case
  const compatibleCases = pools.case.filter((c) => isCaseCompatibleWith(c, motherboard, gpu, cooler));
  const pcCase = pickBestForQuota(compatibleCases, budget * shares.case, weights);
  if (!pcCase) return null;

  // 7. PSU sized for P_req (fallback to P_total)
  const slots: EngineBuildSlots = {
    cpu,
    motherboard,
    ...(gpu ? { gpu } : {}),
    ram,
    storage,
    case: pcCase,
    cooler,
  };
  const power = calculatePower(slots);
  const recommendedPsus = pools.psu.filter(
    (psu) => getPsuSpecs(psu).wattage >= power.recommendedPsuWatts,
  );
  const viablePsus =
    recommendedPsus.length > 0
      ? recommendedPsus
      : pools.psu.filter((psu) => getPsuSpecs(psu).wattage >= power.totalWatts);

  const psu = pickBestForQuota(viablePsus, budget * shares.psu, weights);
  if (!psu) return null;

  slots.psu = psu;
  return slots;
}

function downgradeToFitBudget(
  initialSlots: EngineBuildSlots,
  pools: Record<CategorySlug, EngineProduct[]>,
  budget: number,
  purpose: AutoBuildPurpose,
): EngineBuildSlots {
  const slots: EngineBuildSlots = { ...initialSlots };
  const shares = BUDGET_SHARES[purpose];
  const replaceableSlots: CategorySlug[] = [
    'gpu',
    'motherboard',
    'ram',
    'storage',
    'psu',
    'case',
    'cooler',
  ];

  for (let iteration = 0; iteration < 32; iteration++) {
    const currentTotal = sumBuildPrice(slots);
    if (currentTotal <= budget) {
      break;
    }

    let bestMove: { slot: CategorySlug; replacement: EngineProduct; priority: number } | null = null;

    for (const slot of replaceableSlots) {
      const currentItem = slots[slot];
      if (!currentItem) continue;

      const quota = Math.max(1, budget * (shares[slot] || 0.1));
      const overshootRatio = currentItem.price / quota;

      const cheaperCandidates = pools[slot]
        .filter((cand) => cand.id !== currentItem.id && cand.price < currentItem.price)
        .sort((a, b) => b.performanceScore - a.performanceScore || a.price - b.price);

      for (const candidate of cheaperCandidates) {
        const trial: EngineBuildSlots = { ...slots, [slot]: candidate };
        if (hasBlockingErrors(trial)) continue;

        // Preserve PSU reserve safety when downgrading PSU
        if (slot === 'psu') {
          const trialPower = calculatePower(trial);
          if (getPsuSpecs(candidate).wattage < trialPower.recommendedPsuWatts) {
            continue;
          }
        }

        // Preserve cooler TDP headroom when downgrading cooler
        if (slot === 'cooler' && trial.cpu) {
          if (getCoolerSpecs(candidate).maxTdpWatts < trial.cpu.tdpWatts) {
            continue;
          }
        }

        const savings = currentItem.price - candidate.price;
        const perfDrop = Math.max(1, currentItem.performanceScore - candidate.performanceScore);
        // Prefer trimming components that overshoot their quota with high savings per performance point
        const priority = overshootRatio * (savings / perfDrop);

        if (!bestMove || priority > bestMove.priority) {
          bestMove = { slot, replacement: candidate, priority };
        }
        break;
      }
    }

    if (!bestMove) {
      break;
    }

    slots[bestMove.slot] = bestMove.replacement;
  }

  return slots;
}

function upgradeWithRemainingBudget(
  initialSlots: EngineBuildSlots,
  pools: Record<CategorySlug, EngineProduct[]>,
  budget: number,
  purpose: AutoBuildPurpose,
): EngineBuildSlots {
  const slots: EngineBuildSlots = { ...initialSlots };
  const order = UPGRADE_PRIORITY[purpose];

  for (let pass = 0; pass < 16; pass++) {
    const currentTotal = sumBuildPrice(slots);
    const remaining = budget - currentTotal;
    if (remaining / budget <= 0.08) {
      break;
    }

    let upgraded = false;

    for (const slot of order) {
      const currentItem = slots[slot];
      if (!currentItem) continue;

      const betterCandidates = pools[slot]
        .filter(
          (cand) =>
            cand.id !== currentItem.id &&
            cand.performanceScore > currentItem.performanceScore &&
            cand.price - currentItem.price <= remaining,
        )
        .sort((a, b) => b.performanceScore - a.performanceScore || a.price - b.price);

      for (const candidate of betterCandidates) {
        const trial: EngineBuildSlots = { ...slots, [slot]: candidate };

        // If upgrading GPU/CPU pushes P_req past current PSU, attempt paired PSU upgrade if affordable
        const trialPower = calculatePower(trial);
        if (trial.psu && getPsuSpecs(trial.psu).wattage < trialPower.recommendedPsuWatts) {
          const strongerPsu = pools.psu
            .filter((p) => getPsuSpecs(p).wattage >= trialPower.recommendedPsuWatts)
            .sort((a, b) => a.price - b.price)[0];
          if (!strongerPsu) continue;
          trial.psu = strongerPsu;
          if (sumBuildPrice(trial) > budget) continue;
        }

        // If upgrading CPU pushes TDP past current cooler, check paired cooler upgrade
        if (slot === 'cpu' && trial.cooler && getCoolerSpecs(trial.cooler).maxTdpWatts < candidate.tdpWatts) {
          const cpuSocket = getCpuSpecs(candidate).socket;
          const strongerCooler = pools.cooler
            .filter(
              (c) =>
                getCoolerSpecs(c).supportedSockets.includes(cpuSocket) &&
                getCoolerSpecs(c).maxTdpWatts >= candidate.tdpWatts,
            )
            .sort((a, b) => a.price - b.price)[0];
          if (!strongerCooler) continue;
          trial.cooler = strongerCooler;
          if (sumBuildPrice(trial) > budget) continue;
        }

        if (hasBlockingErrors(trial)) continue;

        Object.assign(slots, trial);
        upgraded = true;
        break;
      }

      if (upgraded) {
        break;
      }
    }

    if (!upgraded) {
      break;
    }
  }

  return slots;
}

function evaluateOverallFitness(
  slots: EngineBuildSlots,
  validation: BuildValidationResultDto,
  budget: number,
  purpose: AutoBuildPurpose,
): number {
  const cpuPerf = slots.cpu?.performanceScore ?? 0;
  const gpuPerf = slots.gpu?.performanceScore ?? 0;
  const ramPerf = slots.ram?.performanceScore ?? 0;
  const storagePerf = slots.storage?.performanceScore ?? 0;
  const casePerf = slots.case?.performanceScore ?? 0;
  const psuPerf = slots.psu?.performanceScore ?? 0;
  const mbPerf = slots.motherboard?.performanceScore ?? 0;

  let weightedPerf: number;
  if (purpose === 'GAMING') {
    weightedPerf =
      gpuPerf * 0.44 +
      cpuPerf * 0.24 +
      ramPerf * 0.1 +
      storagePerf * 0.08 +
      mbPerf * 0.06 +
      psuPerf * 0.04 +
      casePerf * 0.04;
  } else if (purpose === 'WORKSTATION') {
    weightedPerf =
      cpuPerf * 0.36 +
      gpuPerf * 0.24 +
      ramPerf * 0.16 +
      storagePerf * 0.1 +
      mbPerf * 0.06 +
      psuPerf * 0.04 +
      casePerf * 0.04;
  } else {
    weightedPerf =
      cpuPerf * 0.36 +
      storagePerf * 0.22 +
      ramPerf * 0.18 +
      mbPerf * 0.1 +
      psuPerf * 0.07 +
      casePerf * 0.07;
  }

  // Reward healthy CPU/GPU balance and clean warning-free builds
  const warningPenalty = validation.issues.filter((i) => i.severity === 'WARNING').length * 3.5;
  const balanceBonus =
    validation.balance.status === 'BALANCED'
      ? 4
      : validation.balance.status === 'SLIGHT_BOTTLENECK'
        ? 1
        : validation.balance.status === 'BOTTLENECK'
          ? -5
          : 0;

  // Mild utilization bonus for OFFICE so it doesn't needlessly overspend, or for GAMING to use budget effectively
  const utilization = validation.totalPrice / Math.max(1, budget);
  const utilizationBonus = purpose === 'OFFICE' ? (1 - utilization) * 4 : utilization * 3;

  return Math.max(1, Math.min(100, Math.round(weightedPerf + balanceBonus + utilizationBonus - warningPenalty)));
}

function formatPriceUk(amount: number): string {
  return `${new Intl.NumberFormat('uk-UA').format(amount)} ₴`;
}

function buildExplanation(
  purpose: AutoBuildPurpose,
  slots: EngineBuildSlots,
  validation: BuildValidationResultDto,
  requestedBudget: number,
): string {
  const purposeName = BUILD_PURPOSE_LABELS_UK[purpose];
  const cpuName = slots.cpu?.name ?? 'CPU';
  const gpuSegment = slots.gpu
    ? `та відеокартою ${slots.gpu.name}`
    : 'із використанням вбудованої графіки процесора';
  const remaining = requestedBudget - validation.totalPrice;
  const psuText = validation.power.selectedPsuWatts
    ? `Блок живлення ${validation.power.selectedPsuWatts} Вт працює із завантаженням ${validation.power.loadPercent ?? 0}% (рекомендовано ${validation.power.recommendedPsuWatts} Вт).`
    : '';

  return (
    `Підібрано 100% сумісну конфігурацію для сценарію «${purposeName}» на базі ${cpuName} ${gpuSegment}. ` +
    `Загальна вартість складає ${formatPriceUk(validation.totalPrice)} (залишок бюджету: ${formatPriceUk(remaining)}). ` +
    `${psuText} ${validation.balance.status !== 'INCOMPLETE' ? validation.balance.message : ''}`
  ).trim();
}

export function generateAutoBuild(
  catalogProducts: EngineProduct[],
  request: AutoBuildRequestDto,
): AutoBuildResultDto {
  const { budget, purpose } = request;
  const platform: PlatformPreference = request.platform ?? 'ANY';

  const pools: Record<CategorySlug, EngineProduct[]> = {
    cpu: [],
    motherboard: [],
    gpu: [],
    ram: [],
    storage: [],
    psu: [],
    case: [],
    cooler: [],
  };

  for (const product of catalogProducts) {
    if (product.isActive && product.stock > 0) {
      pools[product.categorySlug].push(product);
    }
  }

  let candidateCpus = pools.cpu.filter((cpu) => {
    if (platform === 'AMD') return cpu.brand.toLowerCase() === 'amd';
    if (platform === 'INTEL') return cpu.brand.toLowerCase() === 'intel';
    return true;
  });

  if (candidateCpus.length === 0) {
    const platformLabel = platform === 'ANY' ? 'будь-яка' : platform;
    throw new AutoBuildError(
      'INSUFFICIENT_CATALOG',
      `У каталозі немає доступних процесорів для обраної платформи (${platformLabel}).`,
    );
  }

  let needsDiscreteGpu = purpose !== 'OFFICE';
  if (purpose === 'OFFICE') {
    const igpuCpus = candidateCpus.filter((cpu) => getCpuSpecs(cpu).hasIntegratedGpu);
    if (igpuCpus.length > 0) {
      candidateCpus = igpuCpus;
      needsDiscreteGpu = false;
    } else {
      needsDiscreteGpu = true;
    }
  }

  const requiredCategories: CategorySlug[] = needsDiscreteGpu
    ? ['motherboard', 'gpu', 'ram', 'storage', 'psu', 'case', 'cooler']
    : ['motherboard', 'ram', 'storage', 'psu', 'case', 'cooler'];

  for (const cat of requiredCategories) {
    if (pools[cat].length === 0) {
      throw new AutoBuildError(
        'INSUFFICIENT_CATALOG',
        `Недостатньо товарів у наявності в категорії «${CATEGORY_LABELS_UK[cat]}» для автоматичного підбору.`,
      );
    }
  }

  // Ensure budget downgrade/upgrade passes preserve platform preference and OFFICE iGPU constraints
  const constrainedPools: Record<CategorySlug, EngineProduct[]> = {
    ...pools,
    cpu: candidateCpus,
  };

  let bestCandidate: {
    slots: EngineBuildSlots;
    validation: BuildValidationResultDto;
    overallScore: number;
  } | null = null;
  let minimumFeasibleBudget = Infinity;

  for (const cpu of candidateCpus) {
    const constructed = buildForAnchorCpu(cpu, constrainedPools, budget, purpose, needsDiscreteGpu);
    if (!constructed) continue;

    let adjusted =
      sumBuildPrice(constructed) > budget
        ? downgradeToFitBudget(constructed, constrainedPools, budget, purpose)
        : constructed;

    const afterDowngradePrice = sumBuildPrice(adjusted);
    const afterDowngradeValidation = validateBuild(adjusted);

    if (afterDowngradeValidation.isCompatible && afterDowngradePrice < minimumFeasibleBudget) {
      minimumFeasibleBudget = afterDowngradePrice;
    }

    if (afterDowngradePrice > budget || !afterDowngradeValidation.isCompatible) {
      continue;
    }

    adjusted = upgradeWithRemainingBudget(adjusted, constrainedPools, budget, purpose);
    const finalValidation = validateBuild(adjusted);

    if (!finalValidation.isCompatible || finalValidation.totalPrice > budget) {
      continue;
    }

    const overallScore = evaluateOverallFitness(adjusted, finalValidation, budget, purpose);

    if (
      !bestCandidate ||
      overallScore > bestCandidate.overallScore ||
      (overallScore === bestCandidate.overallScore &&
        finalValidation.totalPrice < bestCandidate.validation.totalPrice)
    ) {
      bestCandidate = {
        slots: adjusted,
        validation: finalValidation,
        overallScore,
      };
    }
  }

  if (!bestCandidate) {
    const minText =
      Number.isFinite(minimumFeasibleBudget)
        ? ` Мінімальна вартість сумісної конфігурації становить ${formatPriceUk(minimumFeasibleBudget)}.`
        : '';
    throw new AutoBuildError(
      'INSUFFICIENT_BUDGET',
      `Недостатній бюджет (${formatPriceUk(budget)}) для сценарію «${BUILD_PURPOSE_LABELS_UK[purpose]}».${minText}`,
      Number.isFinite(minimumFeasibleBudget) ? minimumFeasibleBudget : undefined,
    );
  }

  return {
    purpose,
    requestedBudget: budget,
    totalPrice: bestCandidate.validation.totalPrice,
    remainingBudget: budget - bestCandidate.validation.totalPrice,
    overallScore: bestCandidate.overallScore,
    explanation: buildExplanation(purpose, bestCandidate.slots, bestCandidate.validation, budget),
    slots: bestCandidate.slots,
    validation: bestCandidate.validation,
  };
}
