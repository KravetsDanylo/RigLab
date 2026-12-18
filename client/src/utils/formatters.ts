import type {
  CaseSpecs,
  CoolerSpecs,
  CpuSpecs,
  GpuSpecs,
  MotherboardSpecs,
  ProductDto,
  PsuSpecs,
  RamSpecs,
  StorageSpecs,
} from '@riglab/shared';

const uahFormatter = new Intl.NumberFormat('uk-UA');
const dateFormatter = new Intl.DateTimeFormat('uk-UA', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
const dateTimeFormatter = new Intl.DateTimeFormat('uk-UA', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatUah(amount: number): string {
  return `${uahFormatter.format(Math.round(amount))} ₴`;
}

export function formatDateUk(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

export function formatDateTimeUk(iso: string): string {
  return dateTimeFormatter.format(new Date(iso));
}

export interface SpecRow {
  key: string;
  label: string;
  value: string;
  numericValue?: number;
  higherIsBetter?: boolean;
}

export function getKeySpecBadges(product: ProductDto): string[] {
  switch (product.categorySlug) {
    case 'cpu': {
      const s = product.specs as CpuSpecs;
      return [s.socket, `${s.cores} ядер / ${s.threads} пот.`, `${product.tdpWatts} Вт`];
    }
    case 'motherboard': {
      const s = product.specs as MotherboardSpecs;
      return [s.socket, s.formFactor, s.memoryType];
    }
    case 'gpu': {
      const s = product.specs as GpuSpecs;
      return [`${s.vramGb} ГБ ${s.memoryType}`, `${s.lengthMm} мм`, `${product.tdpWatts} Вт`];
    }
    case 'ram': {
      const s = product.specs as RamSpecs;
      return [s.memoryType, `${s.capacityGb} ГБ (${s.modules}x)`, `${s.speedMhz} МГц`];
    }
    case 'storage': {
      const s = product.specs as StorageSpecs;
      const cap = s.capacityGb >= 1000 ? `${s.capacityGb / 1000} ТБ` : `${s.capacityGb} ГБ`;
      return [s.interface === 'NVMe_M2' ? 'NVMe M.2' : 'SATA', cap, `${s.readSpeedMb} МБ/с`];
    }
    case 'psu': {
      const s = product.specs as PsuSpecs;
      const mod = s.modular === 'Full' ? 'Повна модульність' : s.modular === 'Semi' ? 'Напівмодульний' : 'Немодульний';
      return [`${s.wattage} Вт`, s.efficiency, mod];
    }
    case 'case': {
      const s = product.specs as CaseSpecs;
      return [s.supportedFormFactors.join('/'), `GPU ≤ ${s.maxGpuLengthMm} мм`, s.color];
    }
    case 'cooler': {
      const s = product.specs as CoolerSpecs;
      const kind = s.coolerType === 'Liquid' ? `СРО ${s.radiatorMm ?? 240} мм` : `Башта ${s.heightMm} мм`;
      return [kind, `до ${s.maxTdpWatts} Вт`, `${s.noiseDb} дБ`];
    }
  }
}

export function getStructuredSpecRows(product: ProductDto): SpecRow[] {
  const baseRows: SpecRow[] = [
    { key: 'brand', label: 'Виробник', value: product.brand },
    { key: 'sku', label: 'Артикул (SKU)', value: product.sku },
    {
      key: 'performanceScore',
      label: 'Індекс продуктивності',
      value: `${product.performanceScore} / 100`,
      numericValue: product.performanceScore,
      higherIsBetter: true,
    },
  ];

  switch (product.categorySlug) {
    case 'cpu': {
      const s = product.specs as CpuSpecs;
      return [
        ...baseRows,
        { key: 'socket', label: 'Сокет', value: s.socket },
        { key: 'architecture', label: 'Архітектура', value: s.architecture },
        { key: 'cores', label: 'Кількість ядер', value: `${s.cores}`, numericValue: s.cores, higherIsBetter: true },
        { key: 'threads', label: 'Кількість потоків', value: `${s.threads}`, numericValue: s.threads, higherIsBetter: true },
        { key: 'baseClockGhz', label: 'Базова частота', value: `${s.baseClockGhz} ГГц`, numericValue: s.baseClockGhz, higherIsBetter: true },
        { key: 'boostClockGhz', label: 'Макс. частота (Boost)', value: `${s.boostClockGhz} ГГц`, numericValue: s.boostClockGhz, higherIsBetter: true },
        { key: 'memorySupport', label: 'Підтримка ОЗП', value: s.memorySupport.join(', ') },
        { key: 'hasIntegratedGpu', label: 'Вбудована графіка', value: s.hasIntegratedGpu ? 'Так' : 'Ні' },
        { key: 'tdpWatts', label: 'Теплопакет (TDP)', value: `${product.tdpWatts} Вт`, numericValue: product.tdpWatts, higherIsBetter: false },
      ];
    }
    case 'motherboard': {
      const s = product.specs as MotherboardSpecs;
      return [
        ...baseRows,
        { key: 'socket', label: 'Сокет', value: s.socket },
        { key: 'chipset', label: 'Чипсет', value: s.chipset },
        { key: 'formFactor', label: 'Форм-фактор', value: s.formFactor },
        { key: 'memoryType', label: 'Тип ОЗП', value: s.memoryType },
        { key: 'ramSlots', label: 'Слотів ОЗП', value: `${s.ramSlots}`, numericValue: s.ramSlots, higherIsBetter: true },
        { key: 'maxRamGb', label: 'Макс. обсяг ОЗП', value: `${s.maxRamGb} ГБ`, numericValue: s.maxRamGb, higherIsBetter: true },
        { key: 'm2Slots', label: 'Слотів M.2', value: `${s.m2Slots}`, numericValue: s.m2Slots, higherIsBetter: true },
        { key: 'sataPorts', label: 'Портів SATA', value: `${s.sataPorts}`, numericValue: s.sataPorts, higherIsBetter: true },
      ];
    }
    case 'gpu': {
      const s = product.specs as GpuSpecs;
      return [
        ...baseRows,
        { key: 'vramGb', label: 'Обсяг відеопам’яті', value: `${s.vramGb} ГБ`, numericValue: s.vramGb, higherIsBetter: true },
        { key: 'memoryType', label: 'Тип пам’яті', value: s.memoryType },
        { key: 'lengthMm', label: 'Довжина відеокарти', value: `${s.lengthMm} мм`, numericValue: s.lengthMm, higherIsBetter: false },
        { key: 'tdpWatts', label: 'Енергоспоживання (TDP)', value: `${product.tdpWatts} Вт`, numericValue: product.tdpWatts, higherIsBetter: false },
        { key: 'recommendedPsuWatts', label: 'Рекомендований БЖ', value: `${s.recommendedPsuWatts} Вт`, numericValue: s.recommendedPsuWatts, higherIsBetter: false },
        { key: 'pcieVersion', label: 'Інтерфейс', value: s.pcieVersion },
        { key: 'outputs', label: 'Відеовиходи', value: s.outputs },
      ];
    }
    case 'ram': {
      const s = product.specs as RamSpecs;
      return [
        ...baseRows,
        { key: 'memoryType', label: 'Тип пам’яті', value: s.memoryType },
        { key: 'capacityGb', label: 'Загальний обсяг', value: `${s.capacityGb} ГБ`, numericValue: s.capacityGb, higherIsBetter: true },
        { key: 'modules', label: 'Кількість модулів', value: `${s.modules} шт.` },
        { key: 'speedMhz', label: 'Частота', value: `${s.speedMhz} МГц`, numericValue: s.speedMhz, higherIsBetter: true },
        { key: 'latency', label: 'Таймінги (CAS)', value: s.latency },
      ];
    }
    case 'storage': {
      const s = product.specs as StorageSpecs;
      const capLabel = s.capacityGb >= 1000 ? `${s.capacityGb / 1000} ТБ` : `${s.capacityGb} ГБ`;
      return [
        ...baseRows,
        { key: 'storageType', label: 'Тип накопичувача', value: s.storageType },
        { key: 'interface', label: 'Інтерфейс', value: s.interface === 'NVMe_M2' ? 'NVMe M.2' : 'SATA III' },
        { key: 'capacityGb', label: 'Обсяг', value: capLabel, numericValue: s.capacityGb, higherIsBetter: true },
        { key: 'readSpeedMb', label: 'Швидкість читання', value: `${s.readSpeedMb} МБ/с`, numericValue: s.readSpeedMb, higherIsBetter: true },
        { key: 'writeSpeedMb', label: 'Швидкість запису', value: `${s.writeSpeedMb} МБ/с`, numericValue: s.writeSpeedMb, higherIsBetter: true },
        { key: 'formFactor', label: 'Форм-фактор', value: s.formFactor },
      ];
    }
    case 'psu': {
      const s = product.specs as PsuSpecs;
      const modLabel = s.modular === 'Full' ? 'Повністю модульний' : s.modular === 'Semi' ? 'Напівмодульний' : 'Немодульний';
      return [
        ...baseRows,
        { key: 'wattage', label: 'Потужність', value: `${s.wattage} Вт`, numericValue: s.wattage, higherIsBetter: true },
        { key: 'efficiency', label: 'Сертифікат ККД', value: s.efficiency },
        { key: 'modular', label: 'Модульність кабелів', value: modLabel },
        { key: 'formFactor', label: 'Форм-фактор', value: s.formFactor },
      ];
    }
    case 'case': {
      const s = product.specs as CaseSpecs;
      return [
        ...baseRows,
        { key: 'supportedFormFactors', label: 'Підтримка плат', value: s.supportedFormFactors.join(', ') },
        { key: 'maxGpuLengthMm', label: 'Макс. довжина відеокарти', value: `${s.maxGpuLengthMm} мм`, numericValue: s.maxGpuLengthMm, higherIsBetter: true },
        { key: 'maxCoolerHeightMm', label: 'Макс. висота кулера', value: `${s.maxCoolerHeightMm} мм`, numericValue: s.maxCoolerHeightMm, higherIsBetter: true },
        { key: 'maxRadiatorMm', label: 'Макс. радіатор СРО', value: s.maxRadiatorMm > 0 ? `${s.maxRadiatorMm} мм` : 'Немає', numericValue: s.maxRadiatorMm, higherIsBetter: true },
        { key: 'includedFans', label: 'Вентилятори в комплекті', value: `${s.includedFans} шт.`, numericValue: s.includedFans, higherIsBetter: true },
        { key: 'color', label: 'Колір', value: s.color },
      ];
    }
    case 'cooler': {
      const s = product.specs as CoolerSpecs;
      return [
        ...baseRows,
        { key: 'coolerType', label: 'Тип охолодження', value: s.coolerType === 'Liquid' ? 'Рідинне (СРО)' : 'Повітряне' },
        { key: 'supportedSockets', label: 'Підтримувані сокети', value: s.supportedSockets.join(', ') },
        { key: 'maxTdpWatts', label: 'Макс. розсіюваний TDP', value: `${s.maxTdpWatts} Вт`, numericValue: s.maxTdpWatts, higherIsBetter: true },
        { key: 'heightMm', label: 'Висота', value: `${s.heightMm} мм`, numericValue: s.heightMm, higherIsBetter: false },
        ...(s.radiatorMm ? [{ key: 'radiatorMm', label: 'Розмір радіатора', value: `${s.radiatorMm} мм` }] : []),
        { key: 'noiseDb', label: 'Рівень шуму', value: `${s.noiseDb} дБ`, numericValue: s.noiseDb, higherIsBetter: false },
      ];
    }
  }
}

export const SPEC_FILTER_LABELS_UK: Record<string, string> = {
  socket: 'Сокет',
  cores: 'Кількість ядер',
  hasIntegratedGpu: 'Вбудована графіка',
  formFactor: 'Форм-фактор',
  memoryType: 'Тип пам’яті',
  chipset: 'Чипсет',
  vramGb: 'Обсяг відеопам’яті',
  capacityGb: 'Обсяг',
  speedMhz: 'Частота ОЗП',
  storageType: 'Тип накопичувача',
  interface: 'Інтерфейс',
  wattage: 'Потужність БЖ',
  efficiency: 'Сертифікат ККД',
  modular: 'Модульність',
  supportedFormFactors: 'Підтримка форм-факторів',
  color: 'Колір',
  coolerType: 'Тип охолодження',
  supportedSockets: 'Сумісність із сокетом',
};

export function formatSpecFilterOption(key: string, value: string | number | boolean): string {
  if (typeof value === 'boolean') {
    return value ? 'Є вбудована графіка' : 'Без iGPU';
  }
  if (key === 'vramGb') return `${value} ГБ`;
  if (key === 'capacityGb') {
    const num = Number(value);
    return num >= 1000 ? `${num / 1000} ТБ` : `${num} ГБ`;
  }
  if (key === 'speedMhz') return `${value} МГц`;
  if (key === 'wattage') return `${value} Вт`;
  if (key === 'cores') return `${value} ядер`;
  if (key === 'interface') return value === 'NVMe_M2' ? 'NVMe M.2' : 'SATA';
  if (key === 'modular') {
    if (value === 'Full') return 'Повністю модульний';
    if (value === 'Semi') return 'Напівмодульний';
    return 'Немодульний';
  }
  if (key === 'coolerType') return value === 'Liquid' ? 'Рідинне (СРО)' : 'Повітряне';
  return String(value);
}
