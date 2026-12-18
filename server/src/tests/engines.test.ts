import { describe, expect, it } from 'vitest';
import { CATEGORY_LABELS_UK, type CategorySlug, type ProductDto, type ProductSpecs } from '@riglab/shared';
import {
  AutoBuildError,
  SCENARIO_WEIGHTS,
  analyzeBalance,
  calculateCandidateScore,
  calculatePower,
  evaluateSlotCandidates,
  filterCompatibleProducts,
  generateAutoBuild,
  validateBuild,
} from '../engines/index.js';

function makeProduct(
  overrides: Partial<ProductDto> & {
    id: string;
    sku: string;
    name: string;
    brand: string;
    categorySlug: CategorySlug;
    price: number;
    tdpWatts: number;
    performanceScore: number;
    specs: ProductSpecs;
  },
): ProductDto {
  return {
    categoryId: `cat-${overrides.categorySlug}`,
    categoryNameUk: CATEGORY_LABELS_UK[overrides.categorySlug],
    stock: 10,
    rating: 4.8,
    reviewsCount: 5,
    imageUrl: '/images/cpu-amd.jpg',
    description: 'Тестовий компонент',
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

// ==================== Realistic Fixture Catalog ====================

const cpuRyzen5600G = makeProduct({
  id: 'cpu-5600g',
  sku: 'CPU-5600G',
  name: 'AMD Ryzen 5 5600G',
  brand: 'AMD',
  categorySlug: 'cpu',
  price: 4699,
  tdpWatts: 65,
  performanceScore: 54,
  specs: {
    socket: 'AM4',
    cores: 6,
    threads: 12,
    baseClockGhz: 3.9,
    boostClockGhz: 4.4,
    memorySupport: ['DDR4'],
    hasIntegratedGpu: true,
    architecture: 'Zen 3',
  },
});

const cpuRyzen7800X3D = makeProduct({
  id: 'cpu-7800x3d',
  sku: 'CPU-7800X3D',
  name: 'AMD Ryzen 7 7800X3D',
  brand: 'AMD',
  categorySlug: 'cpu',
  price: 17999,
  tdpWatts: 120,
  performanceScore: 93,
  specs: {
    socket: 'AM5',
    cores: 8,
    threads: 16,
    baseClockGhz: 4.2,
    boostClockGhz: 5.0,
    memorySupport: ['DDR5'],
    hasIntegratedGpu: true,
    architecture: 'Zen 4 3D V-Cache',
  },
});

const cpuIntel13400F = makeProduct({
  id: 'cpu-13400f',
  sku: 'CPU-13400F',
  name: 'Intel Core i5-13400F',
  brand: 'Intel',
  categorySlug: 'cpu',
  price: 7899,
  tdpWatts: 65,
  performanceScore: 72,
  specs: {
    socket: 'LGA1700',
    cores: 10,
    threads: 16,
    baseClockGhz: 2.5,
    boostClockGhz: 4.6,
    memorySupport: ['DDR4', 'DDR5'],
    hasIntegratedGpu: false,
    architecture: 'Raptor Lake',
  },
});

const cpuIntel12100 = makeProduct({
  id: 'cpu-12100',
  sku: 'CPU-12100',
  name: 'Intel Core i3-12100',
  brand: 'Intel',
  categorySlug: 'cpu',
  price: 4299,
  tdpWatts: 60,
  performanceScore: 49,
  specs: {
    socket: 'LGA1700',
    cores: 4,
    threads: 8,
    baseClockGhz: 3.3,
    boostClockGhz: 4.3,
    memorySupport: ['DDR4', 'DDR5'],
    hasIntegratedGpu: true,
    architecture: 'Alder Lake',
  },
});

const mbAm4MiniItx = makeProduct({
  id: 'mb-am4-itx',
  sku: 'MB-AM4-ITX',
  name: 'GIGABYTE A520I AC',
  brand: 'GIGABYTE',
  categorySlug: 'motherboard',
  price: 4199,
  tdpWatts: 0,
  performanceScore: 52,
  specs: {
    socket: 'AM4',
    chipset: 'A520',
    formFactor: 'Mini-ITX',
    memoryType: 'DDR4',
    ramSlots: 2,
    maxRamGb: 64,
    m2Slots: 1,
    sataPorts: 4,
  },
});

const mbAm5Atx = makeProduct({
  id: 'mb-am5-atx',
  sku: 'MB-AM5-ATX',
  name: 'MSI MAG B650 TOMAHAWK WIFI',
  brand: 'MSI',
  categorySlug: 'motherboard',
  price: 8999,
  tdpWatts: 0,
  performanceScore: 84,
  specs: {
    socket: 'AM5',
    chipset: 'B650',
    formFactor: 'ATX',
    memoryType: 'DDR5',
    ramSlots: 4,
    maxRamGb: 192,
    m2Slots: 3,
    sataPorts: 6,
  },
});

const mbLga1700Matx = makeProduct({
  id: 'mb-lga1700-matx',
  sku: 'MB-1700-MATX',
  name: 'GIGABYTE B760M DS3H DDR4',
  brand: 'GIGABYTE',
  categorySlug: 'motherboard',
  price: 4399,
  tdpWatts: 0,
  performanceScore: 60,
  specs: {
    socket: 'LGA1700',
    chipset: 'B760',
    formFactor: 'mATX',
    memoryType: 'DDR4',
    ramSlots: 4,
    maxRamGb: 128,
    m2Slots: 2,
    sataPorts: 4,
  },
});

const mbNoM2NoSata = makeProduct({
  id: 'mb-no-ports',
  sku: 'MB-NO-PORTS',
  name: 'Test Board No Storage Ports',
  brand: 'Test',
  categorySlug: 'motherboard',
  price: 3000,
  tdpWatts: 0,
  performanceScore: 40,
  specs: {
    socket: 'AM5',
    chipset: 'A620',
    formFactor: 'mATX',
    memoryType: 'DDR5',
    ramSlots: 2,
    maxRamGb: 64,
    m2Slots: 0,
    sataPorts: 0,
  },
});

const gpuRx6600 = makeProduct({
  id: 'gpu-rx6600',
  sku: 'GPU-RX6600',
  name: 'Sapphire PULSE RX 6600 8GB',
  brand: 'Sapphire',
  categorySlug: 'gpu',
  price: 9499,
  tdpWatts: 132,
  performanceScore: 52,
  specs: {
    vramGb: 8,
    memoryType: 'GDDR6',
    lengthMm: 193,
    recommendedPsuWatts: 500,
    pcieVersion: 'PCIe 4.0 x8',
    outputs: '1x HDMI, 3x DP',
  },
});

const gpuRtx4070Super = makeProduct({
  id: 'gpu-4070s',
  sku: 'GPU-4070S',
  name: 'ASUS Dual RTX 4070 SUPER 12GB',
  brand: 'ASUS',
  categorySlug: 'gpu',
  price: 27999,
  tdpWatts: 220,
  performanceScore: 85,
  specs: {
    vramGb: 12,
    memoryType: 'GDDR6X',
    lengthMm: 267,
    recommendedPsuWatts: 650,
    pcieVersion: 'PCIe 4.0 x16',
    outputs: '1x HDMI, 3x DP',
  },
});

const gpuRtx4090 = makeProduct({
  id: 'gpu-4090',
  sku: 'GPU-4090',
  name: 'ASUS ROG Strix RTX 4090 24GB',
  brand: 'ASUS',
  categorySlug: 'gpu',
  price: 76999,
  tdpWatts: 450,
  performanceScore: 99,
  specs: {
    vramGb: 24,
    memoryType: 'GDDR6X',
    lengthMm: 358,
    recommendedPsuWatts: 1000,
    pcieVersion: 'PCIe 4.0 x16',
    outputs: '2x HDMI, 3x DP',
  },
});

const ramDdr4_16_2x8 = makeProduct({
  id: 'ram-ddr4-16',
  sku: 'RAM-DDR4-16',
  name: 'Kingston FURY DDR4 16GB (2x8GB)',
  brand: 'Kingston',
  categorySlug: 'ram',
  price: 1699,
  tdpWatts: 10,
  performanceScore: 54,
  specs: {
    memoryType: 'DDR4',
    capacityGb: 16,
    modules: 2,
    speedMhz: 3200,
    latency: 'CL16',
  },
});

const ramDdr4_32_4x8 = makeProduct({
  id: 'ram-ddr4-4x8',
  sku: 'RAM-DDR4-4X8',
  name: 'G.Skill DDR4 32GB (4x8GB)',
  brand: 'G.Skill',
  categorySlug: 'ram',
  price: 3499,
  tdpWatts: 16,
  performanceScore: 70,
  specs: {
    memoryType: 'DDR4',
    capacityGb: 32,
    modules: 4,
    speedMhz: 3600,
    latency: 'CL16',
  },
});

const ramDdr4_128_2x64 = makeProduct({
  id: 'ram-ddr4-128',
  sku: 'RAM-DDR4-128',
  name: 'Workstation DDR4 128GB (2x64GB)',
  brand: 'Kingston',
  categorySlug: 'ram',
  price: 12000,
  tdpWatts: 20,
  performanceScore: 80,
  specs: {
    memoryType: 'DDR4',
    capacityGb: 128,
    modules: 2,
    speedMhz: 3200,
    latency: 'CL18',
  },
});

const ramDdr5_32_2x16 = makeProduct({
  id: 'ram-ddr5-32',
  sku: 'RAM-DDR5-32',
  name: 'G.Skill Trident Z5 Neo DDR5 32GB',
  brand: 'G.Skill',
  categorySlug: 'ram',
  price: 5299,
  tdpWatts: 12,
  performanceScore: 87,
  specs: {
    memoryType: 'DDR5',
    capacityGb: 32,
    modules: 2,
    speedMhz: 6000,
    latency: 'CL30',
  },
});

const storageNvme = makeProduct({
  id: 'ssd-nvme-1tb',
  sku: 'SSD-NVME-1TB',
  name: 'Samsung 990 PRO 1TB NVMe M.2',
  brand: 'Samsung',
  categorySlug: 'storage',
  price: 4399,
  tdpWatts: 8,
  performanceScore: 91,
  specs: {
    storageType: 'SSD',
    interface: 'NVMe_M2',
    capacityGb: 1000,
    readSpeedMb: 7450,
    writeSpeedMb: 6900,
    formFactor: 'M.2 2280',
  },
});

const storageSata = makeProduct({
  id: 'ssd-sata-500',
  sku: 'SSD-SATA-500',
  name: 'Crucial MX500 500GB SATA',
  brand: 'Crucial',
  categorySlug: 'storage',
  price: 1899,
  tdpWatts: 4,
  performanceScore: 46,
  specs: {
    storageType: 'SSD',
    interface: 'SATA',
    capacityGb: 500,
    readSpeedMb: 560,
    writeSpeedMb: 510,
    formFactor: '2.5"',
  },
});

const psu400W = makeProduct({
  id: 'psu-400',
  sku: 'PSU-400',
  name: 'Budget PSU 400W',
  brand: 'Chieftec',
  categorySlug: 'psu',
  price: 1500,
  tdpWatts: 0,
  performanceScore: 40,
  specs: {
    wattage: 400,
    efficiency: '80+ White',
    modular: 'Non',
    formFactor: 'ATX',
  },
});

const psu550W = makeProduct({
  id: 'psu-550',
  sku: 'PSU-550',
  name: 'be quiet! System Power 10 550W',
  brand: 'be quiet!',
  categorySlug: 'psu',
  price: 2299,
  tdpWatts: 0,
  performanceScore: 56,
  specs: {
    wattage: 550,
    efficiency: '80+ Bronze',
    modular: 'Non',
    formFactor: 'ATX',
  },
});

const psu750W = makeProduct({
  id: 'psu-750',
  sku: 'PSU-750',
  name: 'Corsair RM750e 750W Gold',
  brand: 'Corsair',
  categorySlug: 'psu',
  price: 4999,
  tdpWatts: 0,
  performanceScore: 84,
  specs: {
    wattage: 750,
    efficiency: '80+ Gold',
    modular: 'Full',
    formFactor: 'ATX',
  },
});

const psu1000W = makeProduct({
  id: 'psu-1000',
  sku: 'PSU-1000',
  name: 'Seasonic FOCUS GX-1000 1000W',
  brand: 'Seasonic',
  categorySlug: 'psu',
  price: 8999,
  tdpWatts: 0,
  performanceScore: 95,
  specs: {
    wattage: 1000,
    efficiency: '80+ Gold',
    modular: 'Full',
    formFactor: 'ATX',
  },
});

const caseMiniItx = makeProduct({
  id: 'case-itx',
  sku: 'CASE-ITX',
  name: 'Cooler Master NR200 Mini-ITX',
  brand: 'Cooler Master',
  categorySlug: 'case',
  price: 3499,
  tdpWatts: 0,
  performanceScore: 68,
  specs: {
    supportedFormFactors: ['Mini-ITX'],
    maxGpuLengthMm: 330,
    maxCoolerHeightMm: 155,
    maxRadiatorMm: 280,
    includedFans: 2,
    color: 'Чорний',
  },
});

const caseAtxMid = makeProduct({
  id: 'case-atx',
  sku: 'CASE-ATX',
  name: 'Corsair 4000D Airflow',
  brand: 'Corsair',
  categorySlug: 'case',
  price: 4299,
  tdpWatts: 0,
  performanceScore: 84,
  specs: {
    supportedFormFactors: ['ATX', 'mATX', 'Mini-ITX'],
    maxGpuLengthMm: 360,
    maxCoolerHeightMm: 170,
    maxRadiatorMm: 360,
    includedFans: 2,
    color: 'Чорний',
  },
});

const caseCompactMatx = makeProduct({
  id: 'case-matx',
  sku: 'CASE-MATX',
  name: 'DeepCool Matrexx 40 mATX',
  brand: 'DeepCool',
  categorySlug: 'case',
  price: 1899,
  tdpWatts: 0,
  performanceScore: 56,
  specs: {
    supportedFormFactors: ['mATX', 'Mini-ITX'],
    maxGpuLengthMm: 320,
    maxCoolerHeightMm: 165,
    maxRadiatorMm: 240,
    includedFans: 1,
    color: 'Чорний',
  },
});

const coolerAm4Low = makeProduct({
  id: 'cool-am4-low',
  sku: 'COOL-AM4-LOW',
  name: 'Noctua NH-L9a-AM4',
  brand: 'Noctua',
  categorySlug: 'cooler',
  price: 2199,
  tdpWatts: 4,
  performanceScore: 52,
  specs: {
    coolerType: 'Air',
    supportedSockets: ['AM4'],
    maxTdpWatts: 95,
    heightMm: 37,
    noiseDb: 23.6,
  },
});

const coolerWeakUniversal = makeProduct({
  id: 'cool-weak',
  sku: 'COOL-WEAK',
  name: 'Slim Low-TDP Cooler 95W',
  brand: 'ID-COOLING',
  categorySlug: 'cooler',
  price: 799,
  tdpWatts: 4,
  performanceScore: 45,
  specs: {
    coolerType: 'Air',
    supportedSockets: ['AM4', 'AM5', 'LGA1700'],
    maxTdpWatts: 95,
    heightMm: 120,
    noiseDb: 25,
  },
});

const coolerTowerTall = makeProduct({
  id: 'cool-tall',
  sku: 'COOL-TALL',
  name: 'Noctua NH-D15',
  brand: 'Noctua',
  categorySlug: 'cooler',
  price: 4999,
  tdpWatts: 9,
  performanceScore: 93,
  specs: {
    coolerType: 'Air',
    supportedSockets: ['AM4', 'AM5', 'LGA1700'],
    maxTdpWatts: 250,
    heightMm: 165,
    noiseDb: 24.6,
  },
});

const coolerAirBalanced = makeProduct({
  id: 'cool-balanced',
  sku: 'COOL-BALANCED',
  name: 'Thermalright Peerless Assassin 120 SE',
  brand: 'Thermalright',
  categorySlug: 'cooler',
  price: 1999,
  tdpWatts: 8,
  performanceScore: 84,
  specs: {
    coolerType: 'Air',
    supportedSockets: ['AM4', 'AM5', 'LGA1700'],
    maxTdpWatts: 245,
    heightMm: 155,
    noiseDb: 25.6,
  },
});

const coolerAio360 = makeProduct({
  id: 'cool-aio-360',
  sku: 'COOL-AIO-360',
  name: 'Arctic Liquid Freezer III 360',
  brand: 'Arctic',
  categorySlug: 'cooler',
  price: 4799,
  tdpWatts: 18,
  performanceScore: 96,
  specs: {
    coolerType: 'Liquid',
    supportedSockets: ['AM4', 'AM5', 'LGA1700'],
    maxTdpWatts: 350,
    heightMm: 68,
    radiatorMm: 360,
    noiseDb: 24.5,
  },
});

// ==================== 1. PowerCalculator Tests ====================

describe('PowerCalculator', () => {
  it('returns zero wattage and null load for an empty build', () => {
    const result = calculatePower({});
    expect(result.totalWatts).toBe(0);
    expect(result.baseWatts).toBe(0);
    expect(result.recommendedPsuWatts).toBe(0);
    expect(result.selectedPsuWatts).toBeNull();
    expect(result.loadPercent).toBeNull();
    expect(result.breakdown).toEqual({});
  });

  it('computes P_total = sum(P_i) + 50 and rounds P_req up to nearest 50W with 1.3 reserve', () => {
    // 120 (CPU) + 220 (GPU) + 12 (RAM) + 8 (SSD) + 8 (Cooler) + 50 (base) = 418W
    // 418 * 1.3 = 543.4 -> ceil to 50 -> 550W
    const result = calculatePower({
      cpu: cpuRyzen7800X3D,
      gpu: gpuRtx4070Super,
      ram: ramDdr5_32_2x16,
      storage: storageNvme,
      cooler: coolerAirBalanced,
      psu: psu750W,
    });

    expect(result.baseWatts).toBe(50);
    expect(result.totalWatts).toBe(418);
    expect(result.recommendedPsuWatts).toBe(550);
    expect(result.selectedPsuWatts).toBe(750);
    expect(result.loadPercent).toBe(Math.round((418 / 750) * 100));
    expect(result.breakdown).toEqual({
      cpu: 120,
      gpu: 220,
      ram: 12,
      storage: 8,
      cooler: 8,
    });
  });

  it('handles exact 50W boundary without floating-point drift (500W * 1.3 = 650W)', () => {
    // 450 (GPU) + 50 (base) = 500W -> 500 * 1.3 = 650W exactly
    const result = calculatePower({ gpu: gpuRtx4090, psu: psu1000W });
    expect(result.totalWatts).toBe(500);
    expect(result.recommendedPsuWatts).toBe(650);
    expect(result.loadPercent).toBe(50);
  });
});

// ==================== 2. CompatibilityEngine Tests (All 8 Rules) ====================

describe('CompatibilityEngine (8 rules)', () => {
  it('validates a fully compatible AM5 gaming build with 0 issues', () => {
    const result = validateBuild({
      cpu: cpuRyzen7800X3D,
      motherboard: mbAm5Atx,
      gpu: gpuRtx4070Super,
      ram: ramDdr5_32_2x16,
      storage: storageNvme,
      psu: psu750W,
      case: caseAtxMid,
      cooler: coolerAirBalanced,
    });

    expect(result.status).toBe('COMPATIBLE');
    expect(result.isCompatible).toBe(true);
    expect(result.issues).toHaveLength(0);
    expect(result.totalPrice).toBe(
      cpuRyzen7800X3D.price +
        mbAm5Atx.price +
        gpuRtx4070Super.price +
        ramDdr5_32_2x16.price +
        storageNvme.price +
        psu750W.price +
        caseAtxMid.price +
        coolerAirBalanced.price,
    );
  });

  it('R1: detects CPU / Motherboard socket mismatch as ERROR', () => {
    const fail = validateBuild({ cpu: cpuRyzen7800X3D, motherboard: mbLga1700Matx });
    expect(fail.isCompatible).toBe(false);
    expect(fail.status).toBe('INCOMPATIBLE');
    expect(fail.issues.some((i) => i.ruleCode === 'R1' && i.severity === 'ERROR')).toBe(true);

    const pass = validateBuild({ cpu: cpuIntel13400F, motherboard: mbLga1700Matx });
    expect(pass.issues.some((i) => i.ruleCode === 'R1')).toBe(false);
  });

  it('R2: detects RAM / Motherboard memory type mismatch and CPU / RAM partial mismatch', () => {
    const failMb = validateBuild({ motherboard: mbAm5Atx, ram: ramDdr4_16_2x8 });
    expect(failMb.issues.some((i) => i.ruleCode === 'R2' && i.severity === 'ERROR')).toBe(true);

    const failPartial = validateBuild({ cpu: cpuRyzen7800X3D, ram: ramDdr4_16_2x8 });
    expect(failPartial.issues.some((i) => i.ruleCode === 'R2' && i.severity === 'ERROR')).toBe(true);

    const pass = validateBuild({ motherboard: mbAm5Atx, ram: ramDdr5_32_2x16 });
    expect(pass.issues.some((i) => i.ruleCode === 'R2')).toBe(false);
  });

  it('R3: detects RAM module count exceeding slots and capacity exceeding maxRamGb', () => {
    const tooManyModules = validateBuild({ motherboard: mbAm4MiniItx, ram: ramDdr4_32_4x8 });
    expect(tooManyModules.issues.some((i) => i.ruleCode === 'R3' && i.severity === 'ERROR')).toBe(
      true,
    );

    const tooMuchCapacity = validateBuild({ motherboard: mbAm4MiniItx, ram: ramDdr4_128_2x64 });
    expect(tooMuchCapacity.issues.some((i) => i.ruleCode === 'R3' && i.severity === 'ERROR')).toBe(
      true,
    );

    const pass = validateBuild({ motherboard: mbAm4MiniItx, ram: ramDdr4_16_2x8 });
    expect(pass.issues.some((i) => i.ruleCode === 'R3')).toBe(false);
  });

  it('R4: detects Motherboard form factor unsupported by Case', () => {
    const fail = validateBuild({ motherboard: mbAm5Atx, case: caseMiniItx });
    expect(fail.issues.some((i) => i.ruleCode === 'R4' && i.severity === 'ERROR')).toBe(true);

    const pass = validateBuild({ motherboard: mbAm4MiniItx, case: caseMiniItx });
    expect(pass.issues.some((i) => i.ruleCode === 'R4')).toBe(false);
  });

  it('R5: detects GPU length exceeding Case maxGpuLengthMm', () => {
    const fail = validateBuild({ gpu: gpuRtx4090, case: caseCompactMatx });
    expect(fail.issues.some((i) => i.ruleCode === 'R5' && i.severity === 'ERROR')).toBe(true);

    const pass = validateBuild({ gpu: gpuRtx4090, case: caseAtxMid });
    expect(pass.issues.some((i) => i.ruleCode === 'R5')).toBe(false);
  });

  it('R6: checks cooler socket, Air height, Liquid radiator size, and TDP warning', () => {
    // Socket mismatch (AM4-only cooler on AM5 CPU)
    const socketFail = validateBuild({ cpu: cpuRyzen7800X3D, cooler: coolerAm4Low });
    expect(socketFail.issues.some((i) => i.ruleCode === 'R6' && i.severity === 'ERROR')).toBe(true);

    // Air height mismatch (165mm > 155mm)
    const heightFail = validateBuild({ cooler: coolerTowerTall, case: caseMiniItx });
    expect(heightFail.issues.some((i) => i.ruleCode === 'R6' && i.severity === 'ERROR')).toBe(true);

    // Liquid radiator mismatch (360mm > 240mm)
    const radFail = validateBuild({ cooler: coolerAio360, case: caseCompactMatx });
    expect(radFail.issues.some((i) => i.ruleCode === 'R6' && i.severity === 'ERROR')).toBe(true);

    // TDP below CPU TDP -> WARNING (not blocking ERROR)
    const tdpWarn = validateBuild({
      cpu: cpuRyzen7800X3D,
      gpu: gpuRtx4070Super,
      cooler: coolerWeakUniversal,
    });
    expect(tdpWarn.isCompatible).toBe(true);
    expect(tdpWarn.status).toBe('WARNING');
    expect(tdpWarn.issues.some((i) => i.ruleCode === 'R6' && i.severity === 'WARNING')).toBe(true);
  });

  it('R7: detects missing M.2 or SATA ports on Motherboard', () => {
    const failNvme = validateBuild({ motherboard: mbNoM2NoSata, storage: storageNvme });
    expect(failNvme.issues.some((i) => i.ruleCode === 'R7' && i.severity === 'ERROR')).toBe(true);

    const failSata = validateBuild({ motherboard: mbNoM2NoSata, storage: storageSata });
    expect(failSata.issues.some((i) => i.ruleCode === 'R7' && i.severity === 'ERROR')).toBe(true);

    const pass = validateBuild({ motherboard: mbAm5Atx, storage: storageNvme });
    expect(pass.issues.some((i) => i.ruleCode === 'R7')).toBe(false);
  });

  it('R8 & R8_IGPU: validates PSU wattage ERROR/WARNING and CPU without iGPU warning', () => {
    // 120 + 450 + 50 = 620W total, P_req = 850W
    const psuError = validateBuild({ cpu: cpuRyzen7800X3D, gpu: gpuRtx4090, psu: psu550W });
    expect(psuError.isCompatible).toBe(false);
    expect(psuError.issues.some((i) => i.ruleCode === 'R8' && i.severity === 'ERROR')).toBe(true);

    const psuWarning = validateBuild({ cpu: cpuRyzen7800X3D, gpu: gpuRtx4090, psu: psu750W });
    expect(psuWarning.isCompatible).toBe(true);
    expect(psuWarning.status).toBe('WARNING');
    expect(psuWarning.issues.some((i) => i.ruleCode === 'R8' && i.severity === 'WARNING')).toBe(
      true,
    );

    const psuOk = validateBuild({ cpu: cpuRyzen7800X3D, gpu: gpuRtx4090, psu: psu1000W });
    expect(psuOk.issues.some((i) => i.ruleCode === 'R8')).toBe(false);

    // CPU without integrated GPU and no discrete GPU -> R8_IGPU WARNING
    const noIgpu = validateBuild({ cpu: cpuIntel13400F });
    expect(noIgpu.status).toBe('WARNING');
    expect(noIgpu.issues.some((i) => i.ruleCode === 'R8_IGPU' && i.severity === 'WARNING')).toBe(
      true,
    );

    // CPU with integrated GPU and no discrete GPU -> no R8_IGPU warning
    const withIgpu = validateBuild({ cpu: cpuRyzen5600G });
    expect(withIgpu.issues.some((i) => i.ruleCode === 'R8_IGPU')).toBe(false);
  });

  it('filters compatible candidates for a target slot based on existing selections', () => {
    const compatibleMbs = filterCompatibleProducts(
      'motherboard',
      [mbAm4MiniItx, mbAm5Atx, mbLga1700Matx],
      { cpu: cpuRyzen7800X3D },
    );
    expect(compatibleMbs.map((m) => m.id)).toEqual(['mb-am5-atx']);

    const evaluatedCases = evaluateSlotCandidates('case', [caseMiniItx, caseCompactMatx, caseAtxMid], {
      motherboard: mbAm5Atx,
      gpu: gpuRtx4090,
    });
    expect(evaluatedCases.find((c) => c.product.id === 'case-atx')?.isCompatible).toBe(true);
    expect(evaluatedCases.find((c) => c.product.id === 'case-itx')?.isCompatible).toBe(false);
    expect(evaluatedCases.find((c) => c.product.id === 'case-matx')?.isCompatible).toBe(false);
  });

  it('detects R8 PSU overload when evaluating GPU/CPU candidates against a selected PSU', () => {
    // Existing PSU 550W + CPU 120W => 170W total (well within 550W)
    const evaluatedGpus = evaluateSlotCandidates('gpu', [gpuRx6600, gpuRtx4070Super, gpuRtx4090], {
      psu: psu550W,
      cpu: cpuRyzen7800X3D,
    });

    // RX 6600 (132W): total 302W, P_req 400W <= 550W => compatible, no R8
    const rx6600 = evaluatedGpus.find((g) => g.product.id === gpuRx6600.id)!;
    expect(rx6600.isCompatible).toBe(true);
    expect(rx6600.issues.some((i) => i.ruleCode === 'R8')).toBe(false);

    // RTX 4090 (450W): total 620W > 550W => R8 ERROR => incompatible
    const rtx4090 = evaluatedGpus.find((g) => g.product.id === gpuRtx4090.id)!;
    expect(rtx4090.isCompatible).toBe(false);
    expect(rtx4090.issues.some((i) => i.ruleCode === 'R8' && i.severity === 'ERROR')).toBe(true);

    // Non-power-drawing component (Case) is NOT blamed for an already-existing PSU R8 error
    const casesWithPreexistingR8 = evaluateSlotCandidates('case', [caseAtxMid], {
      psu: psu550W,
      cpu: cpuRyzen7800X3D,
      gpu: gpuRtx4090,
      motherboard: mbAm5Atx,
    });
    expect(casesWithPreexistingR8[0]?.isCompatible).toBe(true);
    expect(casesWithPreexistingR8[0]?.issues.some((i) => i.ruleCode === 'R8')).toBe(false);
  });
});

// ==================== 3. BalanceAnalyzer Tests ====================

describe('BalanceAnalyzer', () => {
  it('returns INCOMPLETE when CPU or GPU is missing', () => {
    const result = analyzeBalance({ cpu: cpuRyzen7800X3D });
    expect(result.status).toBe('INCOMPLETE');
    expect(result.cpuScore).toBe(93);
    expect(result.gpuScore).toBeNull();
    expect(result.bottleneckComponent).toBeNull();
  });

  it('classifies BALANCED when delta <= 0.20', () => {
    // |93 - 85| / 93 = 0.086 (9%)
    const result = analyzeBalance({ cpu: cpuRyzen7800X3D, gpu: gpuRtx4070Super });
    expect(result.status).toBe('BALANCED');
    expect(result.deltaPercent).toBe(9);
    expect(result.bottleneckComponent).toBeNull();
  });

  it('classifies SLIGHT_BOTTLENECK when 0.20 < delta <= 0.35', () => {
    // |72 - 52| / 72 = 0.2778 (28%) -> GPU weaker
    const result = analyzeBalance({ cpu: cpuIntel13400F, gpu: gpuRx6600 });
    expect(result.status).toBe('SLIGHT_BOTTLENECK');
    expect(result.deltaPercent).toBe(28);
    expect(result.bottleneckComponent).toBe('gpu');
  });

  it('classifies BOTTLENECK when delta > 0.35 and identifies weaker component', () => {
    // |49 - 99| / 99 = 0.505 (51%) -> CPU bottleneck
    const result = analyzeBalance({ cpu: cpuIntel12100, gpu: gpuRtx4090 });
    expect(result.status).toBe('BOTTLENECK');
    expect(result.deltaPercent).toBe(51);
    expect(result.bottleneckComponent).toBe('cpu');
  });
});

// ==================== 4. AutoBuildEngine Tests ====================

describe('AutoBuildEngine', () => {
  const fixtureCatalog: ProductDto[] = [
    cpuRyzen5600G,
    cpuRyzen7800X3D,
    cpuIntel13400F,
    cpuIntel12100,
    mbAm4MiniItx,
    mbAm5Atx,
    mbLga1700Matx,
    gpuRx6600,
    gpuRtx4070Super,
    gpuRtx4090,
    ramDdr4_16_2x8,
    ramDdr4_32_4x8,
    ramDdr5_32_2x16,
    storageNvme,
    storageSata,
    psu400W,
    psu550W,
    psu750W,
    psu1000W,
    caseMiniItx,
    caseCompactMatx,
    caseAtxMid,
    coolerAm4Low,
    coolerAirBalanced,
    coolerAio360,
  ];

  it('guards division by zero in linear scalarization when pool has uniform price/performance', () => {
    const score = calculateCandidateScore(cpuRyzen5600G, [cpuRyzen5600G], SCENARIO_WEIGHTS.GAMING);
    // pNorm = 1, cNorm = 0 -> (1 - cNorm) = 1, rNorm = 4.8/5 = 0.96
    // 0.6*1 + 0.25*1 + 0.15*0.96 = 0.994
    expect(score).toBeCloseTo(0.994, 4);
  });

  it('excludes inactive and out-of-stock products from selection', () => {
    const outOfStockGpu = { ...gpuRtx4070Super, stock: 0 };
    const catalog = fixtureCatalog.map((p) => (p.id === gpuRtx4070Super.id ? outOfStockGpu : p));

    const result = generateAutoBuild(catalog, { budget: 60000, purpose: 'GAMING', platform: 'ANY' });
    expect(result.slots.gpu?.id).not.toBe(gpuRtx4070Super.id);
    expect(result.validation.isCompatible).toBe(true);
  });

  it('generates a valid OFFICE build using iGPU without discrete GPU within budget', () => {
    const result = generateAutoBuild(fixtureCatalog, {
      budget: 22000,
      purpose: 'OFFICE',
      platform: 'ANY',
    });

    expect(result.validation.isCompatible).toBe(true);
    expect(result.totalPrice).toBeLessThanOrEqual(22000);
    expect(result.slots.gpu).toBeUndefined();
    expect(result.slots.cpu).toBeDefined();
    expect((result.slots.cpu!.specs as { hasIntegratedGpu: boolean }).hasIntegratedGpu).toBe(true);
    expect(result.validation.issues.some((i) => i.ruleCode === 'R8_IGPU')).toBe(false);
    expect(result.slots.motherboard).toBeDefined();
    expect(result.slots.ram).toBeDefined();
    expect(result.slots.storage).toBeDefined();
    expect(result.slots.psu).toBeDefined();
    expect(result.slots.case).toBeDefined();
    expect(result.slots.cooler).toBeDefined();

    // Regression: INTEL OFFICE with headroom must NOT upgrade i3-12100 (iGPU) to i5-13400F (no iGPU)
    const intelOffice = generateAutoBuild(fixtureCatalog, {
      budget: 30000,
      purpose: 'OFFICE',
      platform: 'INTEL',
    });
    expect(intelOffice.slots.gpu).toBeUndefined();
    expect((intelOffice.slots.cpu!.specs as { hasIntegratedGpu: boolean }).hasIntegratedGpu).toBe(
      true,
    );
    expect(intelOffice.validation.issues.some((i) => i.ruleCode === 'R8_IGPU')).toBe(false);
  });

  it('generates valid GAMING builds for AMD and INTEL platforms within budget', () => {
    const amdGaming = generateAutoBuild(fixtureCatalog, {
      budget: 80000,
      purpose: 'GAMING',
      platform: 'AMD',
    });
    expect(amdGaming.validation.isCompatible).toBe(true);
    expect(amdGaming.totalPrice).toBeLessThanOrEqual(80000);
    expect(amdGaming.slots.cpu?.brand).toBe('AMD');
    expect(amdGaming.slots.gpu).toBeDefined();

    const intelGaming = generateAutoBuild(fixtureCatalog, {
      budget: 45000,
      purpose: 'GAMING',
      platform: 'INTEL',
    });
    expect(intelGaming.validation.isCompatible).toBe(true);
    expect(intelGaming.totalPrice).toBeLessThanOrEqual(45000);
    expect(intelGaming.slots.cpu?.brand).toBe('Intel');
    expect(intelGaming.slots.gpu).toBeDefined();
  });

  it('generates a valid WORKSTATION build within budget with zero compatibility errors', () => {
    const result = generateAutoBuild(fixtureCatalog, {
      budget: 75000,
      purpose: 'WORKSTATION',
      platform: 'ANY',
    });

    expect(result.validation.isCompatible).toBe(true);
    expect(result.totalPrice).toBeLessThanOrEqual(75000);
    expect(result.overallScore).toBeGreaterThan(50);
    expect(result.explanation.length).toBeGreaterThan(20);
  });

  it('throws structured INSUFFICIENT_BUDGET error with minimum feasible budget when budget is too low', () => {
    try {
      generateAutoBuild(fixtureCatalog, { budget: 5000, purpose: 'GAMING', platform: 'ANY' });
      expect.unreachable('Expected AutoBuildError');
    } catch (err) {
      expect(err).toBeInstanceOf(AutoBuildError);
      const abErr = err as AutoBuildError;
      expect(abErr.code).toBe('INSUFFICIENT_BUDGET');
      expect(abErr.minimumBudget).toBeDefined();
      expect(abErr.minimumBudget!).toBeGreaterThan(5000);
      expect(abErr.message).toContain('Недостатній бюджет');
    }
  });

  it('throws structured INSUFFICIENT_CATALOG error with Ukrainian category label when a required category is missing', () => {
    const noPsus = fixtureCatalog.filter((p) => p.categorySlug !== 'psu');
    try {
      generateAutoBuild(noPsus, { budget: 50000, purpose: 'GAMING', platform: 'ANY' });
      expect.unreachable('Expected AutoBuildError');
    } catch (err) {
      expect(err).toBeInstanceOf(AutoBuildError);
      const abErr = err as AutoBuildError;
      expect(abErr.code).toBe('INSUFFICIENT_CATALOG');
      expect(abErr.message).toContain('Блоки живлення');
    }
  });
});
