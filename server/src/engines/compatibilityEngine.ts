import {
  CATEGORY_SLUGS,
  type BuildValidationResultDto,
  type CategorySlug,
  type CompatibilityIssueDto,
  type CompatibilityStatus,
} from '@riglab/shared';
import { analyzeBalance } from './balanceAnalyzer.js';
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

export function checkCompatibilityIssues(slots: EngineBuildSlots): CompatibilityIssueDto[] {
  const issues: CompatibilityIssueDto[] = [];

  const cpu = slots.cpu;
  const motherboard = slots.motherboard;
  const gpu = slots.gpu;
  const ram = slots.ram;
  const storage = slots.storage;
  const psu = slots.psu;
  const pcCase = slots.case;
  const cooler = slots.cooler;

  // R1: CPU & Motherboard socket
  if (cpu && motherboard) {
    const cpuSpecs = getCpuSpecs(cpu);
    const mbSpecs = getMotherboardSpecs(motherboard);
    if (cpuSpecs.socket !== mbSpecs.socket) {
      issues.push({
        ruleCode: 'R1',
        severity: 'ERROR',
        slots: ['cpu', 'motherboard'],
        message: `Несумісні сокети: процесор ${cpu.name} (${cpuSpecs.socket}) не підходить до материнської плати ${motherboard.name} (${mbSpecs.socket}).`,
        recommendation: `Оберіть материнську плату із сокетом ${cpuSpecs.socket} або процесор під сокет ${mbSpecs.socket}.`,
      });
    }
  }

  // R2: RAM & Motherboard memory type (plus CPU-vs-RAM check when MB is not yet chosen)
  if (ram && motherboard) {
    const ramSpecs = getRamSpecs(ram);
    const mbSpecs = getMotherboardSpecs(motherboard);
    if (ramSpecs.memoryType !== mbSpecs.memoryType) {
      issues.push({
        ruleCode: 'R2',
        severity: 'ERROR',
        slots: ['ram', 'motherboard'],
        message: `Несумісний тип оперативної пам’яті: обрана ОЗП ${ramSpecs.memoryType}, тоді як плата ${motherboard.name} підтримує лише ${mbSpecs.memoryType}.`,
        recommendation: `Замініть оперативну пам’ять на модулі типу ${mbSpecs.memoryType}.`,
      });
    }
  } else if (ram && cpu && !motherboard) {
    const ramSpecs = getRamSpecs(ram);
    const cpuSpecs = getCpuSpecs(cpu);
    if (!cpuSpecs.memorySupport.includes(ramSpecs.memoryType)) {
      issues.push({
        ruleCode: 'R2',
        severity: 'ERROR',
        slots: ['cpu', 'ram'],
        message: `Процесор ${cpu.name} підтримує ${cpuSpecs.memorySupport.join('/')}, але обрана пам’ять має тип ${ramSpecs.memoryType}.`,
        recommendation: `Оберіть оперативну пам’ять типу ${cpuSpecs.memorySupport.join(' або ')}.`,
      });
    }
  }

  // R3: RAM slots & max capacity
  if (ram && motherboard) {
    const ramSpecs = getRamSpecs(ram);
    const mbSpecs = getMotherboardSpecs(motherboard);
    if (ramSpecs.modules > mbSpecs.ramSlots) {
      issues.push({
        ruleCode: 'R3',
        severity: 'ERROR',
        slots: ['ram', 'motherboard'],
        message: `Кількість модулів ОЗП (${ramSpecs.modules} шт.) перевищує кількість слотів на платі ${motherboard.name} (${mbSpecs.ramSlots} шт.).`,
        recommendation: `Оберіть комплект ОЗП не більше ніж із ${mbSpecs.ramSlots} модулів або плату з 4 слотами.`,
      });
    }
    if (ramSpecs.capacityGb > mbSpecs.maxRamGb) {
      issues.push({
        ruleCode: 'R3',
        severity: 'ERROR',
        slots: ['ram', 'motherboard'],
        message: `Обсяг ОЗП (${ramSpecs.capacityGb} ГБ) перевищує максимальний підтримуваний обсяг плати (${mbSpecs.maxRamGb} ГБ).`,
        recommendation: `Оберіть комплект ОЗП обсягом до ${mbSpecs.maxRamGb} ГБ.`,
      });
    }
  }

  // R4: Motherboard & Case form factor
  if (motherboard && pcCase) {
    const mbSpecs = getMotherboardSpecs(motherboard);
    const caseSpecs = getCaseSpecs(pcCase);
    if (!caseSpecs.supportedFormFactors.includes(mbSpecs.formFactor)) {
      issues.push({
        ruleCode: 'R4',
        severity: 'ERROR',
        slots: ['motherboard', 'case'],
        message: `Корпус ${pcCase.name} підтримує форм-фактори ${caseSpecs.supportedFormFactors.join(', ')}, що не включає плату формату ${mbSpecs.formFactor}.`,
        recommendation: `Оберіть корпус із підтримкою ${mbSpecs.formFactor} або компактнішу материнську плату.`,
      });
    }
  }

  // R5: GPU length & Case clearance
  if (gpu && pcCase) {
    const gpuSpecs = getGpuSpecs(gpu);
    const caseSpecs = getCaseSpecs(pcCase);
    if (gpuSpecs.lengthMm > caseSpecs.maxGpuLengthMm) {
      issues.push({
        ruleCode: 'R5',
        severity: 'ERROR',
        slots: ['gpu', 'case'],
        message: `Довжина відеокарти ${gpu.name} (${gpuSpecs.lengthMm} мм) перевищує максимальну довжину для корпусу ${pcCase.name} (${caseSpecs.maxGpuLengthMm} мм).`,
        recommendation: `Оберіть просторіший корпус (від ${gpuSpecs.lengthMm} мм під GPU) або компактнішу відеокарту.`,
      });
    }
  }

  // R6: Cooler socket, clearance (Air height / Liquid radiator), and TDP capacity
  if (cooler && cpu) {
    const coolerSpecs = getCoolerSpecs(cooler);
    const cpuSpecs = getCpuSpecs(cpu);
    if (!coolerSpecs.supportedSockets.includes(cpuSpecs.socket)) {
      issues.push({
        ruleCode: 'R6',
        severity: 'ERROR',
        slots: ['cooler', 'cpu'],
        message: `Система охолодження ${cooler.name} не підтримує сокет ${cpuSpecs.socket} процесора ${cpu.name}.`,
        recommendation: `Оберіть кулер із кріпленням під сокет ${cpuSpecs.socket}.`,
      });
    }
    if (coolerSpecs.maxTdpWatts < cpu.tdpWatts) {
      issues.push({
        ruleCode: 'R6',
        severity: 'WARNING',
        slots: ['cooler', 'cpu'],
        message: `Теплорозсіювання кулера ${cooler.name} (${coolerSpecs.maxTdpWatts} Вт) нижче за TDP процесора ${cpu.name} (${cpu.tdpWatts} Вт).`,
        recommendation: `Для стабільних температур оберіть кулер із запасом TDP від ${cpu.tdpWatts} Вт.`,
      });
    }
  }

  if (cooler && pcCase) {
    const coolerSpecs = getCoolerSpecs(cooler);
    const caseSpecs = getCaseSpecs(pcCase);
    if (coolerSpecs.coolerType === 'Air' && coolerSpecs.heightMm > caseSpecs.maxCoolerHeightMm) {
      issues.push({
        ruleCode: 'R6',
        severity: 'ERROR',
        slots: ['cooler', 'case'],
        message: `Висота кулера ${cooler.name} (${coolerSpecs.heightMm} мм) перевищує ліміт корпусу ${pcCase.name} (${caseSpecs.maxCoolerHeightMm} мм).`,
        recommendation: `Оберіть нижчий кулер (до ${caseSpecs.maxCoolerHeightMm} мм) або ширший корпус.`,
      });
    }
    if (coolerSpecs.coolerType === 'Liquid') {
      const radiatorMm = coolerSpecs.radiatorMm ?? 240;
      if (caseSpecs.maxRadiatorMm < radiatorMm) {
        issues.push({
          ruleCode: 'R6',
          severity: 'ERROR',
          slots: ['cooler', 'case'],
          message: `Радіатор СРО ${cooler.name} (${radiatorMm} мм) не підтримується корпусом ${pcCase.name} (макс. ${caseSpecs.maxRadiatorMm} мм).`,
          recommendation: `Оберіть корпус із підтримкою радіатора ${radiatorMm} мм або компактнішу СРО/повітряний кулер.`,
        });
      }
    }
  }

  // R7: Storage interface & Motherboard ports
  if (storage && motherboard) {
    const storageSpecs = getStorageSpecs(storage);
    const mbSpecs = getMotherboardSpecs(motherboard);
    if (storageSpecs.interface === 'NVMe_M2' && mbSpecs.m2Slots < 1) {
      issues.push({
        ruleCode: 'R7',
        severity: 'ERROR',
        slots: ['storage', 'motherboard'],
        message: `Накопичувач ${storage.name} потребує слот NVMe M.2, але на платі ${motherboard.name} відсутні слоти M.2.`,
        recommendation: 'Оберіть SATA-накопичувач або материнську плату зі слотом M.2.',
      });
    }
    if (storageSpecs.interface === 'SATA' && mbSpecs.sataPorts < 1) {
      issues.push({
        ruleCode: 'R7',
        severity: 'ERROR',
        slots: ['storage', 'motherboard'],
        message: `Накопичувач ${storage.name} потребує порт SATA, але на платі ${motherboard.name} немає вільних портів SATA.`,
        recommendation: 'Оберіть накопичувач NVMe M.2 або іншу материнську плату.',
      });
    }
  }

  // R8: PSU wattage vs P_total and P_req, plus iGPU absence warning
  const power = calculatePower(slots);
  if (psu) {
    const psuSpecs = getPsuSpecs(psu);
    if (psuSpecs.wattage < power.totalWatts) {
      issues.push({
        ruleCode: 'R8',
        severity: 'ERROR',
        slots: ['psu'],
        message: `Потужності БЖ ${psu.name} (${psuSpecs.wattage} Вт) недостатньо: пікове споживання системи становить ${power.totalWatts} Вт.`,
        recommendation: `Оберіть блок живлення потужністю щонайменше ${power.recommendedPsuWatts} Вт.`,
      });
    } else if (psuSpecs.wattage < power.recommendedPsuWatts) {
      issues.push({
        ruleCode: 'R8',
        severity: 'WARNING',
        slots: ['psu'],
        message: `Блок живлення ${psu.name} (${psuSpecs.wattage} Вт) не забезпечує рекомендований 30% запас ККД (рекомендовано ${power.recommendedPsuWatts} Вт).`,
        recommendation: `Для тихої та надійної роботи бажано обрати БЖ від ${power.recommendedPsuWatts} Вт.`,
      });
    }
  }

  if (cpu && !gpu) {
    const cpuSpecs = getCpuSpecs(cpu);
    if (!cpuSpecs.hasIntegratedGpu) {
      issues.push({
        ruleCode: 'R8_IGPU',
        severity: 'WARNING',
        slots: ['cpu', 'gpu'],
        message: `Процесор ${cpu.name} не має вбудованої графіки, а дискретна відеокарта ще не обрана.`,
        recommendation: 'Додайте дискретну відеокарту або замініть процесор на модель із вбудованим відеоядром.',
      });
    }
  }

  return issues;
}

export function validateBuild(slots: EngineBuildSlots): BuildValidationResultDto {
  const issues = checkCompatibilityIssues(slots);
  const power = calculatePower(slots);
  const balance = analyzeBalance(slots);

  const hasError = issues.some((issue) => issue.severity === 'ERROR');
  const hasWarning = issues.some((issue) => issue.severity === 'WARNING');

  const status: CompatibilityStatus = hasError
    ? 'INCOMPATIBLE'
    : hasWarning
      ? 'WARNING'
      : 'COMPATIBLE';

  let totalPrice = 0;
  for (const slug of CATEGORY_SLUGS) {
    const item = slots[slug];
    if (item) {
      totalPrice += item.price;
    }
  }

  return {
    status,
    isCompatible: !hasError,
    issues,
    power,
    balance,
    totalPrice,
  };
}

export interface EvaluatedCandidate {
  product: EngineProduct;
  isCompatible: boolean;
  issues: CompatibilityIssueDto[];
}

export function evaluateSlotCandidates(
  targetSlot: CategorySlug,
  candidates: EngineProduct[],
  currentSlots: EngineBuildSlots,
): EvaluatedCandidate[] {
  const baselineIssues = checkCompatibilityIssues(currentSlots);
  const baselineR8Severity = baselineIssues.find((issue) => issue.ruleCode === 'R8')?.severity;

  return candidates.map((candidate) => {
    const nextSlots: EngineBuildSlots = {
      ...currentSlots,
      [targetSlot]: candidate,
    };
    const allIssues = checkCompatibilityIssues(nextSlots);
    const relevantIssues = allIssues.filter((issue) => {
      if (issue.slots.includes(targetSlot)) {
        return true;
      }
      // Flag PSU power budget conflicts introduced or escalated by adding a power-drawing component
      if (issue.ruleCode === 'R8' && candidate.tdpWatts > 0) {
        if (!baselineR8Severity) {
          return true;
        }
        if (baselineR8Severity === 'WARNING' && issue.severity === 'ERROR') {
          return true;
        }
      }
      return false;
    });
    const hasError = relevantIssues.some((issue) => issue.severity === 'ERROR');

    return {
      product: candidate,
      isCompatible: !hasError,
      issues: relevantIssues,
    };
  });
}

export function filterCompatibleProducts(
  targetSlot: CategorySlug,
  candidates: EngineProduct[],
  currentSlots: EngineBuildSlots,
): EngineProduct[] {
  return evaluateSlotCandidates(targetSlot, candidates, currentSlots)
    .filter((entry) => entry.isCompatible)
    .map((entry) => entry.product);
}
