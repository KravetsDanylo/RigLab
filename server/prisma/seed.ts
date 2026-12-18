import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import {
  BuildPurpose,
  DeliveryMethod,
  OrderStatus,
  PaymentMethod,
  Prisma,
  PrismaClient,
  UserRole,
} from '@prisma/client';
import type { CategorySlug, ProductSpecs } from '@riglab/shared';
import { ASSEMBLY_FEE_UAH } from '@riglab/shared';
import { parseProductSpecs } from '../src/validators/specs.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(currentDir, '../../.env') });
dotenv.config();

const prisma = new PrismaClient();

interface SeedCategory {
  slug: CategorySlug;
  nameUk: string;
  sortOrder: number;
  icon: string;
}

interface SeedProduct {
  sku: string;
  name: string;
  brand: string;
  categorySlug: CategorySlug;
  price: number;
  stock: number;
  tdpWatts: number;
  performanceScore: number;
  imageUrl: string;
  description: string;
  specs: ProductSpecs;
}

const CATEGORIES: SeedCategory[] = [
  { slug: 'cpu', nameUk: 'Процесори', sortOrder: 1, icon: 'Cpu' },
  { slug: 'motherboard', nameUk: 'Материнські плати', sortOrder: 2, icon: 'CircuitBoard' },
  { slug: 'gpu', nameUk: 'Відеокарти', sortOrder: 3, icon: 'MonitorPlay' },
  { slug: 'ram', nameUk: 'Оперативна пам’ять', sortOrder: 4, icon: 'MemoryStick' },
  { slug: 'storage', nameUk: 'Накопичувачі', sortOrder: 5, icon: 'HardDrive' },
  { slug: 'psu', nameUk: 'Блоки живлення', sortOrder: 6, icon: 'Zap' },
  { slug: 'case', nameUk: 'Корпуси', sortOrder: 7, icon: 'Box' },
  { slug: 'cooler', nameUk: 'Охолодження процесора', sortOrder: 8, icon: 'Fan' },
];

const PRODUCTS: SeedProduct[] = [
  // ===================== 1. CPU (9) =====================
  {
    sku: 'RL-CPU-001',
    name: 'AMD Ryzen 5 5600G',
    brand: 'AMD',
    categorySlug: 'cpu',
    price: 4699,
    stock: 14,
    tdpWatts: 65,
    performanceScore: 54,
    imageUrl: '/images/cpu-amd.jpg',
    description:
      '6-ядерний процесор із вбудованою графікою Radeon Vega 7 для офісних, навчальних та компактних домашніх ПК без дискретної відеокарти.',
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
  },
  {
    sku: 'RL-CPU-002',
    name: 'AMD Ryzen 5 5600',
    brand: 'AMD',
    categorySlug: 'cpu',
    price: 4999,
    stock: 18,
    tdpWatts: 65,
    performanceScore: 62,
    imageUrl: '/images/cpu-amd.jpg',
    description:
      'Збалансований 6-ядерний процесор платформи AM4 з великим L3-кешем 32 МБ та підтримкою PCIe 4.0 для доступних ігрових збірок.',
    specs: {
      socket: 'AM4',
      cores: 6,
      threads: 12,
      baseClockGhz: 3.5,
      boostClockGhz: 4.4,
      memorySupport: ['DDR4'],
      hasIntegratedGpu: false,
      architecture: 'Zen 3',
    },
  },
  {
    sku: 'RL-CPU-003',
    name: 'AMD Ryzen 7 5700X3D',
    brand: 'AMD',
    categorySlug: 'cpu',
    price: 9499,
    stock: 9,
    tdpWatts: 105,
    performanceScore: 79,
    imageUrl: '/images/cpu-amd.jpg',
    description:
      'Ігровий 8-ядерний процесор із технологією 3D V-Cache (96 МБ L3), що забезпечує високу частоту кадрів на перевіреній платформі AM4.',
    specs: {
      socket: 'AM4',
      cores: 8,
      threads: 16,
      baseClockGhz: 3.0,
      boostClockGhz: 4.1,
      memorySupport: ['DDR4'],
      hasIntegratedGpu: false,
      architecture: 'Zen 3 3D V-Cache',
    },
  },
  {
    sku: 'RL-CPU-004',
    name: 'AMD Ryzen 5 7600',
    brand: 'AMD',
    categorySlug: 'cpu',
    price: 8499,
    stock: 15,
    tdpWatts: 65,
    performanceScore: 75,
    imageUrl: '/images/cpu-amd.jpg',
    description:
      'Сучасний 6-ядерний процесор платформи AM5 із підтримкою DDR5, PCIe 5.0 та вбудованим графічним ядром для універсальних систем.',
    specs: {
      socket: 'AM5',
      cores: 6,
      threads: 12,
      baseClockGhz: 3.8,
      boostClockGhz: 5.1,
      memorySupport: ['DDR5'],
      hasIntegratedGpu: true,
      architecture: 'Zen 4',
    },
  },
  {
    sku: 'RL-CPU-005',
    name: 'AMD Ryzen 7 7800X3D',
    brand: 'AMD',
    categorySlug: 'cpu',
    price: 17999,
    stock: 7,
    tdpWatts: 120,
    performanceScore: 93,
    imageUrl: '/images/cpu-amd.jpg',
    description:
      'Флагманський ігровий процесор AM5 із технологією 3D V-Cache та високою енергоефективністю для найвимогливіших сучасних ігор.',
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
  },
  {
    sku: 'RL-CPU-006',
    name: 'AMD Ryzen 9 7950X',
    brand: 'AMD',
    categorySlug: 'cpu',
    price: 24499,
    stock: 4,
    tdpWatts: 170,
    performanceScore: 97,
    imageUrl: '/images/cpu-amd.jpg',
    description:
      'Професійний 16-ядерний 32-потоковий процесор для рендерингу, компіляції, 3D-моделювання та важких багатопотокових робочих станцій.',
    specs: {
      socket: 'AM5',
      cores: 16,
      threads: 32,
      baseClockGhz: 4.5,
      boostClockGhz: 5.7,
      memorySupport: ['DDR5'],
      hasIntegratedGpu: true,
      architecture: 'Zen 4',
    },
  },
  {
    sku: 'RL-CPU-007',
    name: 'Intel Core i3-12100',
    brand: 'Intel',
    categorySlug: 'cpu',
    price: 4299,
    stock: 16,
    tdpWatts: 60,
    performanceScore: 49,
    imageUrl: '/images/cpu-intel.jpg',
    description:
      'Енергоефективний 4-ядерний процесор LGA1700 з інтегрованою графікою Intel UHD 730 для надійних офісних і навчальних робочих місць.',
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
  },
  {
    sku: 'RL-CPU-008',
    name: 'Intel Core i5-13400F',
    brand: 'Intel',
    categorySlug: 'cpu',
    price: 7899,
    stock: 12,
    tdpWatts: 65,
    performanceScore: 72,
    imageUrl: '/images/cpu-intel.jpg',
    description:
      'Гібридний 10-ядерний процесор (6P+4E) без вбудованої графіки з оптимальним співвідношенням ціни та продуктивності в іграх і роботі.',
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
  },
  {
    sku: 'RL-CPU-009',
    name: 'Intel Core i7-14700K',
    brand: 'Intel',
    categorySlug: 'cpu',
    price: 18499,
    stock: 2,
    tdpWatts: 125,
    performanceScore: 92,
    imageUrl: '/images/cpu-intel.jpg',
    description:
      'Високопродуктивний 20-ядерний процесор (8P+12E) з розблокованим множником та Intel UHD 770 для топових ігрових і креативних станцій.',
    specs: {
      socket: 'LGA1700',
      cores: 20,
      threads: 28,
      baseClockGhz: 3.4,
      boostClockGhz: 5.6,
      memorySupport: ['DDR4', 'DDR5'],
      hasIntegratedGpu: true,
      architecture: 'Raptor Lake Refresh',
    },
  },

  // ===================== 2. MOTHERBOARD (9) =====================
  {
    sku: 'RL-MB-001',
    name: 'ASUS PRIME B550M-K',
    brand: 'ASUS',
    categorySlug: 'motherboard',
    price: 3599,
    stock: 14,
    tdpWatts: 0,
    performanceScore: 55,
    imageUrl: '/images/mb-matx.jpg',
    description:
      'Компактна материнська плата формату mATX на чипсеті B550 із двома слотами M.2 та підтримкою PCIe 4.0 для процесорів AMD AM4.',
    specs: {
      socket: 'AM4',
      chipset: 'B550',
      formFactor: 'mATX',
      memoryType: 'DDR4',
      ramSlots: 4,
      maxRamGb: 128,
      m2Slots: 2,
      sataPorts: 4,
    },
  },
  {
    sku: 'RL-MB-002',
    name: 'MSI B550-A PRO',
    brand: 'MSI',
    categorySlug: 'motherboard',
    price: 4899,
    stock: 11,
    tdpWatts: 0,
    performanceScore: 68,
    imageUrl: '/images/mb-atx.jpg',
    description:
      'Повнорозмірна ATX-плата AM4 із посиленою підсистемою живлення VRM, радіатором M.2 Shield Frozr та 6 портами SATA.',
    specs: {
      socket: 'AM4',
      chipset: 'B550',
      formFactor: 'ATX',
      memoryType: 'DDR4',
      ramSlots: 4,
      maxRamGb: 128,
      m2Slots: 2,
      sataPorts: 6,
    },
  },
  {
    sku: 'RL-MB-003',
    name: 'GIGABYTE A520I AC',
    brand: 'GIGABYTE',
    categorySlug: 'motherboard',
    price: 4199,
    stock: 6,
    tdpWatts: 0,
    performanceScore: 52,
    imageUrl: '/images/mb-matx.jpg',
    description:
      'Ультракомпактна Mini-ITX плата для сокета AM4 із вбудованим модулем Wi-Fi, 2 слотами DDR4 та слотом NVMe M.2.',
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
  },
  {
    sku: 'RL-MB-004',
    name: 'ASRock B650M Pro RS',
    brand: 'ASRock',
    categorySlug: 'motherboard',
    price: 5899,
    stock: 13,
    tdpWatts: 0,
    performanceScore: 73,
    imageUrl: '/images/mb-matx.jpg',
    description:
      'Функціональна mATX-плата для платформи AM5 із підтримкою DDR5, трьома слотами M.2 та ефективним охолодженням зони живлення.',
    specs: {
      socket: 'AM5',
      chipset: 'B650',
      formFactor: 'mATX',
      memoryType: 'DDR5',
      ramSlots: 4,
      maxRamGb: 192,
      m2Slots: 3,
      sataPorts: 4,
    },
  },
  {
    sku: 'RL-MB-005',
    name: 'MSI MAG B650 TOMAHAWK WIFI',
    brand: 'MSI',
    categorySlug: 'motherboard',
    price: 8999,
    stock: 9,
    tdpWatts: 0,
    performanceScore: 84,
    imageUrl: '/images/mb-atx.jpg',
    description:
      'Надійна ігрова плата формату ATX на чипсеті B650 з потужним VRM 14+2+1 фаз, Wi-Fi 6E та підтримкою швидкої DDR5.',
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
  },
  {
    sku: 'RL-MB-006',
    name: 'ASUS ROG STRIX X670E-F GAMING WIFI',
    brand: 'ASUS',
    categorySlug: 'motherboard',
    price: 15499,
    stock: 4,
    tdpWatts: 0,
    performanceScore: 95,
    imageUrl: '/images/mb-atx.jpg',
    description:
      'Преміальна материнська плата X670E з повноцінною підтримкою PCIe 5.0 для GPU та NVMe, 4 слотами M.2 та Wi-Fi 6E.',
    specs: {
      socket: 'AM5',
      chipset: 'X670E',
      formFactor: 'ATX',
      memoryType: 'DDR5',
      ramSlots: 4,
      maxRamGb: 192,
      m2Slots: 4,
      sataPorts: 4,
    },
  },
  {
    sku: 'RL-MB-007',
    name: 'GIGABYTE B760M DS3H DDR4',
    brand: 'GIGABYTE',
    categorySlug: 'motherboard',
    price: 4399,
    stock: 15,
    tdpWatts: 0,
    performanceScore: 60,
    imageUrl: '/images/mb-matx.jpg',
    description:
      'Практична mATX-плата LGA1700 з підтримкою доступної пам’яті DDR4, двома слотами M.2 та мережевим контролером 2.5 Гбіт/с.',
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
  },
  {
    sku: 'RL-MB-008',
    name: 'MSI PRO B760-P WIFI DDR5',
    brand: 'MSI',
    categorySlug: 'motherboard',
    price: 6999,
    stock: 10,
    tdpWatts: 0,
    performanceScore: 76,
    imageUrl: '/images/mb-atx.jpg',
    description:
      'Універсальна ATX-плата LGA1700 із підтримкою DDR5, Wi-Fi 6E та стабільною системою живлення для процесорів Intel 12–14 поколінь.',
    specs: {
      socket: 'LGA1700',
      chipset: 'B760',
      formFactor: 'ATX',
      memoryType: 'DDR5',
      ramSlots: 4,
      maxRamGb: 192,
      m2Slots: 2,
      sataPorts: 4,
    },
  },
  {
    sku: 'RL-MB-009',
    name: 'ASUS TUF GAMING Z790-PLUS WIFI',
    brand: 'ASUS',
    categorySlug: 'motherboard',
    price: 11299,
    stock: 3,
    tdpWatts: 0,
    performanceScore: 90,
    imageUrl: '/images/mb-atx.jpg',
    description:
      'Потужна плата на флагманському чипсеті Z790 з підтримкою розгону K-процесорів Intel, 4 слотами M.2 та посиленими радіаторами.',
    specs: {
      socket: 'LGA1700',
      chipset: 'Z790',
      formFactor: 'ATX',
      memoryType: 'DDR5',
      ramSlots: 4,
      maxRamGb: 192,
      m2Slots: 4,
      sataPorts: 4,
    },
  },

  // ===================== 3. GPU (9) =====================
  {
    sku: 'RL-GPU-001',
    name: 'Sapphire PULSE Radeon RX 6600 8GB',
    brand: 'Sapphire',
    categorySlug: 'gpu',
    price: 9499,
    stock: 12,
    tdpWatts: 132,
    performanceScore: 52,
    imageUrl: '/images/gpu-dual.jpg',
    description:
      'Компактна й тиха відеокарта початкового ігрового рівня для комфортного 1080p-геймінгу з низьким енергоспоживанням.',
    specs: {
      vramGb: 8,
      memoryType: 'GDDR6',
      lengthMm: 193,
      recommendedPsuWatts: 500,
      pcieVersion: 'PCIe 4.0 x8',
      outputs: '1x HDMI 2.1, 3x DisplayPort 1.4',
    },
  },
  {
    sku: 'RL-GPU-002',
    name: 'ASUS Dual GeForce RTX 4060 OC 8GB',
    brand: 'ASUS',
    categorySlug: 'gpu',
    price: 13499,
    stock: 15,
    tdpWatts: 115,
    performanceScore: 62,
    imageUrl: '/images/gpu-dual.jpg',
    description:
      'Енергоефективна відеокарта архітектури Ada Lovelace із підтримкою DLSS 3 та трасування променів у компактному двовентиляторному корпусі.',
    specs: {
      vramGb: 8,
      memoryType: 'GDDR6',
      lengthMm: 227,
      recommendedPsuWatts: 550,
      pcieVersion: 'PCIe 4.0 x8',
      outputs: '1x HDMI 2.1a, 3x DisplayPort 1.4a',
    },
  },
  {
    sku: 'RL-GPU-003',
    name: 'MSI GeForce RTX 4060 Ti VENTUS 2X 8GB',
    brand: 'MSI',
    categorySlug: 'gpu',
    price: 17999,
    stock: 10,
    tdpWatts: 160,
    performanceScore: 70,
    imageUrl: '/images/gpu-dual.jpg',
    description:
      'Продуктивна компактна відеокарта для високих налаштувань у 1080p та 1440p із фірмовою системою охолодження TORX Fan 4.0.',
    specs: {
      vramGb: 8,
      memoryType: 'GDDR6',
      lengthMm: 199,
      recommendedPsuWatts: 550,
      pcieVersion: 'PCIe 4.0 x8',
      outputs: '1x HDMI 2.1a, 3x DisplayPort 1.4a',
    },
  },
  {
    sku: 'RL-GPU-004',
    name: 'GIGABYTE Radeon RX 7700 XT GAMING OC 12GB',
    brand: 'GIGABYTE',
    categorySlug: 'gpu',
    price: 19999,
    stock: 9,
    tdpWatts: 245,
    performanceScore: 77,
    imageUrl: '/images/gpu-triple.jpg',
    description:
      'Трьохвентиляторна відеокарта з 12 ГБ відеопам’яті для плавної гри у роздільній здатності QHD (1440p) на максимальних налаштуваннях.',
    specs: {
      vramGb: 12,
      memoryType: 'GDDR6',
      lengthMm: 302,
      recommendedPsuWatts: 700,
      pcieVersion: 'PCIe 4.0 x16',
      outputs: '2x HDMI 2.1, 2x DisplayPort 2.1',
    },
  },
  {
    sku: 'RL-GPU-005',
    name: 'Sapphire NITRO+ Radeon RX 7800 XT 16GB',
    brand: 'Sapphire',
    categorySlug: 'gpu',
    price: 24499,
    stock: 8,
    tdpWatts: 263,
    performanceScore: 83,
    imageUrl: '/images/gpu-triple.jpg',
    description:
      'Відеокарта із 16 ГБ GDDR6 та масивною системою охолодження для тривалої роботи в QHD-геймінгу та графічних редакторах.',
    specs: {
      vramGb: 16,
      memoryType: 'GDDR6',
      lengthMm: 320,
      recommendedPsuWatts: 700,
      pcieVersion: 'PCIe 4.0 x16',
      outputs: '2x HDMI 2.1, 2x DisplayPort 2.1',
    },
  },
  {
    sku: 'RL-GPU-006',
    name: 'ASUS Dual GeForce RTX 4070 SUPER 12GB',
    brand: 'ASUS',
    categorySlug: 'gpu',
    price: 27999,
    stock: 11,
    tdpWatts: 220,
    performanceScore: 85,
    imageUrl: '/images/gpu-dual.jpg',
    description:
      'Збалансований хіт для 1440p-ігор та 3D-рендерингу в Blender/CUDA з високою продуктивністю на ват і помірними габаритами.',
    specs: {
      vramGb: 12,
      memoryType: 'GDDR6X',
      lengthMm: 267,
      recommendedPsuWatts: 650,
      pcieVersion: 'PCIe 4.0 x16',
      outputs: '1x HDMI 2.1a, 3x DisplayPort 1.4a',
    },
  },
  {
    sku: 'RL-GPU-007',
    name: 'MSI GeForce RTX 4070 Ti SUPER GAMING X SLIM 16GB',
    brand: 'MSI',
    categorySlug: 'gpu',
    price: 38999,
    stock: 6,
    tdpWatts: 285,
    performanceScore: 90,
    imageUrl: '/images/gpu-triple.jpg',
    description:
      'Потужна 16-гігабайтна відеокарта для 1440p/4K-геймінгу, роботи з локальними ШІ-моделями та відеомонтажу у високій роздільності.',
    specs: {
      vramGb: 16,
      memoryType: 'GDDR6X',
      lengthMm: 307,
      recommendedPsuWatts: 750,
      pcieVersion: 'PCIe 4.0 x16',
      outputs: '1x HDMI 2.1a, 3x DisplayPort 1.4a',
    },
  },
  {
    sku: 'RL-GPU-008',
    name: 'GIGABYTE GeForce RTX 4080 SUPER WINDFORCE V2 16GB',
    brand: 'GIGABYTE',
    categorySlug: 'gpu',
    price: 49999,
    stock: 2,
    tdpWatts: 320,
    performanceScore: 95,
    imageUrl: '/images/gpu-triple.jpg',
    description:
      'Топова 4K-відеокарта з випарною камерою WINDFORCE, 16 ГБ швидкої пам’яті GDDR6X та колосальною обчислювальною потужністю.',
    specs: {
      vramGb: 16,
      memoryType: 'GDDR6X',
      lengthMm: 330,
      recommendedPsuWatts: 850,
      pcieVersion: 'PCIe 4.0 x16',
      outputs: '1x HDMI 2.1a, 3x DisplayPort 1.4a',
    },
  },
  {
    sku: 'RL-GPU-009',
    name: 'ASUS ROG Strix GeForce RTX 4090 OC 24GB',
    brand: 'ASUS',
    categorySlug: 'gpu',
    price: 76999,
    stock: 1,
    tdpWatts: 450,
    performanceScore: 99,
    imageUrl: '/images/gpu-triple.jpg',
    description:
      'Абсолютний флагман із 24 ГБ GDDR6X для безкомпромісного 4K-геймінгу, нейромереж, машинного навчання та професійного 3D-рендерингу.',
    specs: {
      vramGb: 24,
      memoryType: 'GDDR6X',
      lengthMm: 358,
      recommendedPsuWatts: 1000,
      pcieVersion: 'PCIe 4.0 x16',
      outputs: '2x HDMI 2.1a, 3x DisplayPort 1.4a',
    },
  },

  // ===================== 4. RAM (9) =====================
  {
    sku: 'RL-RAM-001',
    name: 'Kingston FURY Beast DDR4 16GB (2x8GB) 3200MHz',
    brand: 'Kingston',
    categorySlug: 'ram',
    price: 1699,
    stock: 25,
    tdpWatts: 10,
    performanceScore: 54,
    imageUrl: '/images/ram-ddr4.jpg',
    description:
      'Надійний двоканальний комплект DDR4 з низькопрофільними алюмінієвими радіаторами та підтримкою профілів Intel XMP.',
    specs: {
      memoryType: 'DDR4',
      capacityGb: 16,
      modules: 2,
      speedMhz: 3200,
      latency: 'CL16',
    },
  },
  {
    sku: 'RL-RAM-002',
    name: 'Corsair Vengeance LPX DDR4 32GB (2x16GB) 3200MHz',
    brand: 'Corsair',
    categorySlug: 'ram',
    price: 2999,
    stock: 19,
    tdpWatts: 12,
    performanceScore: 66,
    imageUrl: '/images/ram-ddr4.jpg',
    description:
      '32 ГБ швидкої низькопрофільної пам’яті DDR4 для сучасних ігор, розробки та багатозадачності без конфлікту з баштовими кулерами.',
    specs: {
      memoryType: 'DDR4',
      capacityGb: 32,
      modules: 2,
      speedMhz: 3200,
      latency: 'CL16',
    },
  },
  {
    sku: 'RL-RAM-003',
    name: 'G.Skill Ripjaws V DDR4 32GB (4x8GB) 3600MHz',
    brand: 'G.Skill',
    categorySlug: 'ram',
    price: 3499,
    stock: 10,
    tdpWatts: 16,
    performanceScore: 70,
    imageUrl: '/images/ram-ddr4.jpg',
    description:
      'Чотиримодульний комплект DDR4-3600 із низькими таймінгами для 4-слотових материнських плат AM4 та LGA1700.',
    specs: {
      memoryType: 'DDR4',
      capacityGb: 32,
      modules: 4,
      speedMhz: 3600,
      latency: 'CL16',
    },
  },
  {
    sku: 'RL-RAM-004',
    name: 'Kingston FURY Renegade DDR4 64GB (2x32GB) 3600MHz',
    brand: 'Kingston',
    categorySlug: 'ram',
    price: 5999,
    stock: 7,
    tdpWatts: 15,
    performanceScore: 78,
    imageUrl: '/images/ram-ddr4.jpg',
    description:
      'Великий обсяг 64 ГБ DDR4 двома модулями для віртуалізації, Docker-контейнерів, відеомонтажу та інженерного ПЗ.',
    specs: {
      memoryType: 'DDR4',
      capacityGb: 64,
      modules: 2,
      speedMhz: 3600,
      latency: 'CL18',
    },
  },
  {
    sku: 'RL-RAM-005',
    name: 'Crucial Pro DDR5 16GB (2x8GB) 5600MHz',
    brand: 'Crucial',
    categorySlug: 'ram',
    price: 2599,
    stock: 16,
    tdpWatts: 10,
    performanceScore: 68,
    imageUrl: '/images/ram-ddr5.jpg',
    description:
      'Стартовий комплект нового покоління DDR5 для сучасних систем AM5 та LGA1700 з ефективним тепловідведенням.',
    specs: {
      memoryType: 'DDR5',
      capacityGb: 16,
      modules: 2,
      speedMhz: 5600,
      latency: 'CL46',
    },
  },
  {
    sku: 'RL-RAM-006',
    name: 'Kingston FURY Beast DDR5 32GB (2x16GB) 5600MHz',
    brand: 'Kingston',
    categorySlug: 'ram',
    price: 4499,
    stock: 20,
    tdpWatts: 12,
    performanceScore: 79,
    imageUrl: '/images/ram-ddr5.jpg',
    description:
      'Універсальний комплект 32 ГБ DDR5 із підтримкою AMD EXPO та Intel XMP 3.0 для стабільної роботи ігрових та робочих ПК.',
    specs: {
      memoryType: 'DDR5',
      capacityGb: 32,
      modules: 2,
      speedMhz: 5600,
      latency: 'CL36',
    },
  },
  {
    sku: 'RL-RAM-007',
    name: 'G.Skill Trident Z5 Neo DDR5 32GB (2x16GB) 6000MHz',
    brand: 'G.Skill',
    categorySlug: 'ram',
    price: 5299,
    stock: 14,
    tdpWatts: 12,
    performanceScore: 87,
    imageUrl: '/images/ram-ddr5.jpg',
    description:
      'Оптимальний ігровий комплект DDR5-6000 CL30 із сертифікацією AMD EXPO для максимальної пропускної здатності та мінімальних затримок.',
    specs: {
      memoryType: 'DDR5',
      capacityGb: 32,
      modules: 2,
      speedMhz: 6000,
      latency: 'CL30',
    },
  },
  {
    sku: 'RL-RAM-008',
    name: 'Corsair Vengeance DDR5 64GB (2x32GB) 6000MHz',
    brand: 'Corsair',
    categorySlug: 'ram',
    price: 9499,
    stock: 8,
    tdpWatts: 16,
    performanceScore: 93,
    imageUrl: '/images/ram-ddr5.jpg',
    description:
      '64 ГБ високошвидкісної пам’яті DDR5-6000 для професійних робочих станцій, компіляції великих проєктів та 4K-монтажу.',
    specs: {
      memoryType: 'DDR5',
      capacityGb: 64,
      modules: 2,
      speedMhz: 6000,
      latency: 'CL30',
    },
  },
  {
    sku: 'RL-RAM-009',
    name: 'Kingston FURY Renegade DDR5 64GB (4x16GB) 6400MHz',
    brand: 'Kingston',
    categorySlug: 'ram',
    price: 10999,
    stock: 3,
    tdpWatts: 20,
    performanceScore: 95,
    imageUrl: '/images/ram-ddr5.jpg',
    description:
      'Чотиримодульний ентузіастський комплект DDR5-6400 для заповнення всіх 4 слотів високопродуктивних платформ.',
    specs: {
      memoryType: 'DDR5',
      capacityGb: 64,
      modules: 4,
      speedMhz: 6400,
      latency: 'CL32',
    },
  },

  // ===================== 5. STORAGE (9) =====================
  {
    sku: 'RL-SSD-001',
    name: 'Kingston NV2 500GB NVMe M.2',
    brand: 'Kingston',
    categorySlug: 'storage',
    price: 1599,
    stock: 28,
    tdpWatts: 5,
    performanceScore: 58,
    imageUrl: '/images/storage-nvme.jpg',
    description:
      'Доступний накопичувач NVMe PCIe 4.0 на 500 ГБ для швидкого завантаження операційної системи та офісних програм.',
    specs: {
      storageType: 'SSD',
      interface: 'NVMe_M2',
      capacityGb: 500,
      readSpeedMb: 3500,
      writeSpeedMb: 2100,
      formFactor: 'M.2 2280',
    },
  },
  {
    sku: 'RL-SSD-002',
    name: 'WD Blue SN580 1TB NVMe M.2',
    brand: 'Western Digital',
    categorySlug: 'storage',
    price: 2699,
    stock: 22,
    tdpWatts: 6,
    performanceScore: 72,
    imageUrl: '/images/storage-nvme.jpg',
    description:
      'Швидкий і холодний NVMe SSD на 1 ТБ із ресурсом 600 TBW — золотий стандарт для сучасного домашнього або ігрового ПК.',
    specs: {
      storageType: 'SSD',
      interface: 'NVMe_M2',
      capacityGb: 1000,
      readSpeedMb: 4150,
      writeSpeedMb: 4150,
      formFactor: 'M.2 2280',
    },
  },
  {
    sku: 'RL-SSD-003',
    name: 'Kingston KC3000 1TB NVMe PCIe 4.0',
    brand: 'Kingston',
    categorySlug: 'storage',
    price: 3699,
    stock: 17,
    tdpWatts: 8,
    performanceScore: 86,
    imageUrl: '/images/storage-nvme.jpg',
    description:
      'Високошвидкісний накопичувач із DRAM-буфером та графеновим радіатором зі швидкістю читання до 7000 МБ/с.',
    specs: {
      storageType: 'SSD',
      interface: 'NVMe_M2',
      capacityGb: 1000,
      readSpeedMb: 7000,
      writeSpeedMb: 6000,
      formFactor: 'M.2 2280',
    },
  },
  {
    sku: 'RL-SSD-004',
    name: 'Samsung 990 PRO 1TB NVMe M.2',
    brand: 'Samsung',
    categorySlug: 'storage',
    price: 4399,
    stock: 14,
    tdpWatts: 8,
    performanceScore: 91,
    imageUrl: '/images/storage-nvme.jpg',
    description:
      'Флагманський PCIe 4.0 SSD із контрольованим тепловиділенням та рекордною продуктивністю випадкового читання/запису.',
    specs: {
      storageType: 'SSD',
      interface: 'NVMe_M2',
      capacityGb: 1000,
      readSpeedMb: 7450,
      writeSpeedMb: 6900,
      formFactor: 'M.2 2280',
    },
  },
  {
    sku: 'RL-SSD-005',
    name: 'WD Black SN850X 2TB NVMe M.2',
    brand: 'Western Digital',
    categorySlug: 'storage',
    price: 6899,
    stock: 11,
    tdpWatts: 9,
    performanceScore: 94,
    imageUrl: '/images/storage-nvme.jpg',
    description:
      'Місткий 2-терабайтний ігровий NVMe SSD зі швидкістю читання 7300 МБ/с для великої бібліотеки ААА-ігор і відеопроєктів.',
    specs: {
      storageType: 'SSD',
      interface: 'NVMe_M2',
      capacityGb: 2000,
      readSpeedMb: 7300,
      writeSpeedMb: 6600,
      formFactor: 'M.2 2280',
    },
  },
  {
    sku: 'RL-SSD-006',
    name: 'Samsung 990 PRO 4TB NVMe M.2',
    brand: 'Samsung',
    categorySlug: 'storage',
    price: 13999,
    stock: 3,
    tdpWatts: 10,
    performanceScore: 98,
    imageUrl: '/images/storage-nvme.jpg',
    description:
      'Топовий професійний накопичувач обсягом 4 ТБ для робочих станцій із відео 4K/8K, базами даних та масивами вихідного коду.',
    specs: {
      storageType: 'SSD',
      interface: 'NVMe_M2',
      capacityGb: 4000,
      readSpeedMb: 7450,
      writeSpeedMb: 6900,
      formFactor: 'M.2 2280',
    },
  },
  {
    sku: 'RL-SSD-007',
    name: 'Crucial MX500 500GB 2.5" SATA',
    brand: 'Crucial',
    categorySlug: 'storage',
    price: 1899,
    stock: 16,
    tdpWatts: 4,
    performanceScore: 46,
    imageUrl: '/images/storage-sata.jpg',
    description:
      'Перевірений часом 2.5-дюймовий SATA SSD із DRAM-кешем для надійного зберігання даних та модернізації наявних систем.',
    specs: {
      storageType: 'SSD',
      interface: 'SATA',
      capacityGb: 500,
      readSpeedMb: 560,
      writeSpeedMb: 510,
      formFactor: '2.5"',
    },
  },
  {
    sku: 'RL-SSD-008',
    name: 'Samsung 870 EVO 1TB 2.5" SATA',
    brand: 'Samsung',
    categorySlug: 'storage',
    price: 3499,
    stock: 12,
    tdpWatts: 4,
    performanceScore: 54,
    imageUrl: '/images/storage-sata.jpg',
    description:
      'Еталон надійності серед SATA-накопичувачів на 1 ТБ із ресурсом 600 TBW та стабільною швидкістю запису.',
    specs: {
      storageType: 'SSD',
      interface: 'SATA',
      capacityGb: 1000,
      readSpeedMb: 560,
      writeSpeedMb: 530,
      formFactor: '2.5"',
    },
  },
  {
    sku: 'RL-HDD-009',
    name: 'Seagate BarraCuda 2TB 3.5" SATA HDD',
    brand: 'Seagate',
    categorySlug: 'storage',
    price: 2499,
    stock: 14,
    tdpWatts: 8,
    performanceScore: 38,
    imageUrl: '/images/storage-sata.jpg',
    description:
      'Місткий жорсткий диск на 2 ТБ (7200 об/хв) для резервних копій, медіаархівів та додаткового файлового сховища.',
    specs: {
      storageType: 'HDD',
      interface: 'SATA',
      capacityGb: 2000,
      readSpeedMb: 220,
      writeSpeedMb: 210,
      formFactor: '3.5"',
    },
  },

  // ===================== 6. PSU (9) =====================
  {
    sku: 'RL-PSU-001',
    name: 'be quiet! System Power 10 550W',
    brand: 'be quiet!',
    categorySlug: 'psu',
    price: 2299,
    stock: 19,
    tdpWatts: 0,
    performanceScore: 56,
    imageUrl: '/images/psu-standard.jpg',
    description:
      'Тихий і надійний блок живлення 550 Вт із сертифікатом 80 Plus Bronze та повним набором систем захисту для офісних і базових ПК.',
    specs: {
      wattage: 550,
      efficiency: '80+ Bronze',
      modular: 'Non',
      formFactor: 'ATX',
    },
  },
  {
    sku: 'RL-PSU-002',
    name: 'MSI MAG A650BN 650W',
    brand: 'MSI',
    categorySlug: 'psu',
    price: 2599,
    stock: 22,
    tdpWatts: 0,
    performanceScore: 64,
    imageUrl: '/images/psu-standard.jpg',
    description:
      'Доступний блок живлення 650 Вт із DC-DC перетворювачем та 80 Plus Bronze для середньоцінових ігрових конфігурацій.',
    specs: {
      wattage: 650,
      efficiency: '80+ Bronze',
      modular: 'Non',
      formFactor: 'ATX',
    },
  },
  {
    sku: 'RL-PSU-003',
    name: 'Chieftec Proton BDF-650C 650W',
    brand: 'Chieftec',
    categorySlug: 'psu',
    price: 2999,
    stock: 15,
    tdpWatts: 0,
    performanceScore: 68,
    imageUrl: '/images/psu-modular.jpg',
    description:
      'Напівмодульний блок живлення 650 Вт для акуратного кабель-менеджменту та стабільної подачі живлення.',
    specs: {
      wattage: 650,
      efficiency: '80+ Bronze',
      modular: 'Semi',
      formFactor: 'ATX',
    },
  },
  {
    sku: 'RL-PSU-004',
    name: 'Seasonic G12 GC-750 750W Gold',
    brand: 'Seasonic',
    categorySlug: 'psu',
    price: 4199,
    stock: 14,
    tdpWatts: 0,
    performanceScore: 76,
    imageUrl: '/images/psu-standard.jpg',
    description:
      'Високоефективний блок живлення 750 Вт 80 Plus Gold від Seasonic із тихим керуванням вентилятором S2FC.',
    specs: {
      wattage: 750,
      efficiency: '80+ Gold',
      modular: 'Non',
      formFactor: 'ATX',
    },
  },
  {
    sku: 'RL-PSU-005',
    name: 'Corsair RM750e 750W Modular ATX 3.0',
    brand: 'Corsair',
    categorySlug: 'psu',
    price: 4999,
    stock: 13,
    tdpWatts: 0,
    performanceScore: 84,
    imageUrl: '/images/psu-modular.jpg',
    description:
      'Повністю модульний БЖ 750 Вт стандарту ATX 3.0 із кабелем 12VHPWR та режимом Zero RPM для тихих ігрових збірок.',
    specs: {
      wattage: 750,
      efficiency: '80+ Gold',
      modular: 'Full',
      formFactor: 'ATX',
    },
  },
  {
    sku: 'RL-PSU-006',
    name: 'be quiet! Pure Power 12 M 850W Gold',
    brand: 'be quiet!',
    categorySlug: 'psu',
    price: 5999,
    stock: 11,
    tdpWatts: 0,
    performanceScore: 89,
    imageUrl: '/images/psu-modular.jpg',
    description:
      'Майже безшумний модульний БЖ на 850 Вт із підтримкою PCIe 5.0 12VHPWR та ККД до 93.2%.',
    specs: {
      wattage: 850,
      efficiency: '80+ Gold',
      modular: 'Full',
      formFactor: 'ATX',
    },
  },
  {
    sku: 'RL-PSU-007',
    name: 'MSI MPG A850G PCIE5 850W Gold',
    brand: 'MSI',
    categorySlug: 'psu',
    price: 6299,
    stock: 9,
    tdpWatts: 0,
    performanceScore: 90,
    imageUrl: '/images/psu-modular.jpg',
    description:
      'Повністю модульний блок живлення 850 Вт на 100% японських конденсаторах із нативним роз’ємом 16-pin для RTX 40-ї серії.',
    specs: {
      wattage: 850,
      efficiency: '80+ Gold',
      modular: 'Full',
      formFactor: 'ATX',
    },
  },
  {
    sku: 'RL-PSU-008',
    name: 'Seasonic FOCUS GX-1000 ATX 3.0 1000W',
    brand: 'Seasonic',
    categorySlug: 'psu',
    price: 8999,
    stock: 6,
    tdpWatts: 0,
    performanceScore: 95,
    imageUrl: '/images/psu-modular.jpg',
    description:
      'Флагманський кіловатний БЖ із 10-річною надійністю, повністю модульними кабелями та запасом потужності під RTX 4080/4090.',
    specs: {
      wattage: 1000,
      efficiency: '80+ Gold',
      modular: 'Full',
      formFactor: 'ATX',
    },
  },
  {
    sku: 'RL-PSU-009',
    name: 'be quiet! Dark Power 13 1000W Titanium',
    brand: 'be quiet!',
    categorySlug: 'psu',
    price: 11999,
    stock: 2,
    tdpWatts: 0,
    performanceScore: 98,
    imageUrl: '/images/psu-modular.jpg',
    description:
      'Елітний блок живлення сертифікації 80 Plus Titanium (ККД до 95.8%) із безрамковим вентилятором Silent Wings для топових робочих станцій.',
    specs: {
      wattage: 1000,
      efficiency: '80+ Titanium',
      modular: 'Full',
      formFactor: 'ATX',
    },
  },

  // ===================== 7. CASE (9) =====================
  {
    sku: 'RL-CASE-001',
    name: 'DeepCool Matrexx 40 mATX Black',
    brand: 'DeepCool',
    categorySlug: 'case',
    price: 1899,
    stock: 18,
    tdpWatts: 0,
    performanceScore: 56,
    imageUrl: '/images/case-black.jpg',
    description:
      'Компактний добре вентильований корпус формату Mini-Tower для материнських плат mATX та Mini-ITX із загартованим склом.',
    specs: {
      supportedFormFactors: ['mATX', 'Mini-ITX'],
      maxGpuLengthMm: 320,
      maxCoolerHeightMm: 165,
      maxRadiatorMm: 280,
      includedFans: 1,
      color: 'Чорний',
    },
  },
  {
    sku: 'RL-CASE-002',
    name: 'Cooler Master NR200 Mini-ITX Black',
    brand: 'Cooler Master',
    categorySlug: 'case',
    price: 3499,
    stock: 7,
    tdpWatts: 0,
    performanceScore: 68,
    imageUrl: '/images/case-black.jpg',
    description:
      'Ультракомпактний SFF-корпус виключно під Mini-ITX плати з продуманим повітряним потоком і обмеженням висоти кулера 155 мм.',
    specs: {
      supportedFormFactors: ['Mini-ITX'],
      maxGpuLengthMm: 330,
      maxCoolerHeightMm: 155,
      maxRadiatorMm: 280,
      includedFans: 2,
      color: 'Чорний',
    },
  },
  {
    sku: 'RL-CASE-003',
    name: 'Zalman S2 TG Black',
    brand: 'Zalman',
    categorySlug: 'case',
    price: 1999,
    stock: 16,
    tdpWatts: 0,
    performanceScore: 58,
    imageUrl: '/images/case-black.jpg',
    description:
      'Доступний Mid-Tower корпус із підтримкою ATX, трьома комплектними вентиляторами та сітчастою передньою панеллю.',
    specs: {
      supportedFormFactors: ['ATX', 'mATX', 'Mini-ITX'],
      maxGpuLengthMm: 330,
      maxCoolerHeightMm: 156,
      maxRadiatorMm: 240,
      includedFans: 3,
      color: 'Чорний',
    },
  },
  {
    sku: 'RL-CASE-004',
    name: 'MSI MAG FORGE 112R Black',
    brand: 'MSI',
    categorySlug: 'case',
    price: 2899,
    stock: 14,
    tdpWatts: 0,
    performanceScore: 70,
    imageUrl: '/images/case-black.jpg',
    description:
      'Ігровий корпус Mid-Tower із 4 встановленими вентиляторами, магнітними пиловими фільтрами та бічною панеллю із загартованого скла.',
    specs: {
      supportedFormFactors: ['ATX', 'mATX', 'Mini-ITX'],
      maxGpuLengthMm: 330,
      maxCoolerHeightMm: 160,
      maxRadiatorMm: 240,
      includedFans: 4,
      color: 'Чорний',
    },
  },
  {
    sku: 'RL-CASE-005',
    name: 'DeepCool CC560 WH White',
    brand: 'DeepCool',
    categorySlug: 'case',
    price: 2699,
    stock: 13,
    tdpWatts: 0,
    performanceScore: 71,
    imageUrl: '/images/case-white.jpg',
    description:
      'Стильний білий Mid-Tower корпус із 4 попередньо встановленими вентиляторами та підтримкою відеокарт довжиною до 370 мм.',
    specs: {
      supportedFormFactors: ['ATX', 'mATX', 'Mini-ITX'],
      maxGpuLengthMm: 370,
      maxCoolerHeightMm: 163,
      maxRadiatorMm: 360,
      includedFans: 4,
      color: 'Білий',
    },
  },
  {
    sku: 'RL-CASE-006',
    name: 'Corsair 4000D Airflow Black',
    brand: 'Corsair',
    categorySlug: 'case',
    price: 4299,
    stock: 15,
    tdpWatts: 0,
    performanceScore: 84,
    imageUrl: '/images/case-black.jpg',
    description:
      'Популярний корпус із перфорованою сталевою передньою панеллю, системою RapidRoute для кабелів та високою якістю матеріалів.',
    specs: {
      supportedFormFactors: ['ATX', 'mATX', 'Mini-ITX'],
      maxGpuLengthMm: 360,
      maxCoolerHeightMm: 170,
      maxRadiatorMm: 360,
      includedFans: 2,
      color: 'Чорний',
    },
  },
  {
    sku: 'RL-CASE-007',
    name: 'NZXT H5 Flow White',
    brand: 'NZXT',
    categorySlug: 'case',
    price: 4499,
    stock: 11,
    tdpWatts: 0,
    performanceScore: 85,
    imageUrl: '/images/case-white.jpg',
    description:
      'Мінімалістичний білий корпус із направленим нижнім вентилятором для обдуву відеокарти та бездоганним кабель-менеджментом.',
    specs: {
      supportedFormFactors: ['ATX', 'mATX', 'Mini-ITX'],
      maxGpuLengthMm: 365,
      maxCoolerHeightMm: 165,
      maxRadiatorMm: 280,
      includedFans: 2,
      color: 'Білий',
    },
  },
  {
    sku: 'RL-CASE-008',
    name: 'Lian Li Lancool 216 Black',
    brand: 'Lian Li',
    categorySlug: 'case',
    price: 4899,
    stock: 9,
    tdpWatts: 0,
    performanceScore: 91,
    imageUrl: '/images/case-black.jpg',
    description:
      'Продуктивний корпус із двома фронтальними 160-мм вентиляторами та просторим інтер’єром для флагманських відеокарт і 360-мм СРО.',
    specs: {
      supportedFormFactors: ['ATX', 'mATX', 'Mini-ITX'],
      maxGpuLengthMm: 392,
      maxCoolerHeightMm: 180,
      maxRadiatorMm: 360,
      includedFans: 3,
      color: 'Чорний',
    },
  },
  {
    sku: 'RL-CASE-009',
    name: 'Fractal Design Meshify 2 White TG',
    brand: 'Fractal Design',
    categorySlug: 'case',
    price: 6999,
    stock: 4,
    tdpWatts: 0,
    performanceScore: 96,
    imageUrl: '/images/case-white.jpg',
    description:
      'Преміальний просторий корпус для робочих станцій і флагманських збірок із модульним шасі та підтримкою найбільших відеокарт.',
    specs: {
      supportedFormFactors: ['ATX', 'mATX', 'Mini-ITX'],
      maxGpuLengthMm: 467,
      maxCoolerHeightMm: 185,
      maxRadiatorMm: 360,
      includedFans: 3,
      color: 'Білий',
    },
  },

  // ===================== 8. COOLER (9) =====================
  {
    sku: 'RL-COOL-001',
    name: 'ID-COOLING SE-214-XT Black',
    brand: 'ID-COOLING',
    categorySlug: 'cooler',
    price: 899,
    stock: 24,
    tdpWatts: 5,
    performanceScore: 56,
    imageUrl: '/images/cooler-air.svg',
    description:
      'Доступний баштовий кулер із 4 мідними тепловими трубками та 120-мм PWM-вентилятором для процесорів із TDP до 180 Вт.',
    specs: {
      coolerType: 'Air',
      supportedSockets: ['AM4', 'AM5', 'LGA1700'],
      maxTdpWatts: 180,
      heightMm: 150,
      noiseDb: 26.6,
    },
  },
  {
    sku: 'RL-COOL-002',
    name: 'DeepCool AG400',
    brand: 'DeepCool',
    categorySlug: 'cooler',
    price: 1149,
    stock: 20,
    tdpWatts: 5,
    performanceScore: 64,
    imageUrl: '/images/cooler-air.svg',
    description:
      'Компактна односекційна башта з ефективним розсіюванням до 220 Вт та швидким монтажем без зняття вентилятора.',
    specs: {
      coolerType: 'Air',
      supportedSockets: ['AM4', 'AM5', 'LGA1700'],
      maxTdpWatts: 220,
      heightMm: 150,
      noiseDb: 29.4,
    },
  },
  {
    sku: 'RL-COOL-003',
    name: 'be quiet! Pure Rock 2 Black',
    brand: 'be quiet!',
    categorySlug: 'cooler',
    price: 1799,
    stock: 15,
    tdpWatts: 5,
    performanceScore: 66,
    imageUrl: '/images/cooler-air.svg',
    description:
      'Тихий баштовий кулер з асиметричною конструкцією, що не перекриває слоти ОЗП, розрахований на 150 Вт TDP.',
    specs: {
      coolerType: 'Air',
      supportedSockets: ['AM4', 'AM5', 'LGA1700'],
      maxTdpWatts: 150,
      heightMm: 155,
      noiseDb: 24.4,
    },
  },
  {
    sku: 'RL-COOL-004',
    name: 'Noctua NH-L9a-AM4 Low-Profile',
    brand: 'Noctua',
    categorySlug: 'cooler',
    price: 2199,
    stock: 8,
    tdpWatts: 4,
    performanceScore: 52,
    imageUrl: '/images/cooler-air.svg',
    description:
      'Ультранизькопрофільний преміальний кулер висотою лише 37 мм спеціально для компактних AM4-систем із 65-ватними процесорами.',
    specs: {
      coolerType: 'Air',
      supportedSockets: ['AM4'],
      maxTdpWatts: 95,
      heightMm: 37,
      noiseDb: 23.6,
    },
  },
  {
    sku: 'RL-COOL-005',
    name: 'Thermalright Peerless Assassin 120 SE',
    brand: 'Thermalright',
    categorySlug: 'cooler',
    price: 1999,
    stock: 18,
    tdpWatts: 8,
    performanceScore: 84,
    imageUrl: '/images/cooler-air.svg',
    description:
      'Двосекційний суперкулер із 6 тепловими трубками та двома 120-мм вентиляторами — лідер за співвідношенням ціни та ефективності.',
    specs: {
      coolerType: 'Air',
      supportedSockets: ['AM4', 'AM5', 'LGA1700'],
      maxTdpWatts: 245,
      heightMm: 155,
      noiseDb: 25.6,
    },
  },
  {
    sku: 'RL-COOL-006',
    name: 'DeepCool AK620 Digital Black',
    brand: 'DeepCool',
    categorySlug: 'cooler',
    price: 3299,
    stock: 11,
    tdpWatts: 9,
    performanceScore: 88,
    imageUrl: '/images/cooler-air.svg',
    description:
      'Потужна двобаштова система повітряного охолодження на 260 Вт TDP із цифровою панеллю моніторингу температури CPU.',
    specs: {
      coolerType: 'Air',
      supportedSockets: ['AM4', 'AM5', 'LGA1700'],
      maxTdpWatts: 260,
      heightMm: 162,
      noiseDb: 28.0,
    },
  },
  {
    sku: 'RL-COOL-007',
    name: 'Noctua NH-D15 chromax.black',
    brand: 'Noctua',
    categorySlug: 'cooler',
    price: 4999,
    stock: 6,
    tdpWatts: 9,
    performanceScore: 93,
    imageUrl: '/images/cooler-air.svg',
    description:
      'Легендарний двобаштовий флагманський повітряний кулер висотою 165 мм із двома 140-мм вентиляторами NF-A15 для тихої роботи.',
    specs: {
      coolerType: 'Air',
      supportedSockets: ['AM4', 'AM5', 'LGA1700'],
      maxTdpWatts: 250,
      heightMm: 165,
      noiseDb: 24.6,
    },
  },
  {
    sku: 'RL-COOL-008',
    name: 'Arctic Liquid Freezer III 240',
    brand: 'Arctic',
    categorySlug: 'cooler',
    price: 3899,
    stock: 12,
    tdpWatts: 14,
    performanceScore: 90,
    imageUrl: '/images/cooler-liquid.jpg',
    description:
      'Ефективна 240-мм система рідинного охолодження (СРО) з потовщеним 38-мм радіатором та вбудованим VRM-вентилятором на помпі.',
    specs: {
      coolerType: 'Liquid',
      supportedSockets: ['AM4', 'AM5', 'LGA1700'],
      maxTdpWatts: 280,
      heightMm: 68,
      radiatorMm: 240,
      noiseDb: 23.0,
    },
  },
  {
    sku: 'RL-COOL-009',
    name: 'Arctic Liquid Freezer III 360',
    brand: 'Arctic',
    categorySlug: 'cooler',
    price: 4799,
    stock: 7,
    tdpWatts: 18,
    performanceScore: 96,
    imageUrl: '/images/cooler-liquid.jpg',
    description:
      'Флагманська 360-мм СРО для гарячих багатоядерних процесорів Ryzen 9 та Core i7/i9 під тривалими навантаженнями рендерингу.',
    specs: {
      coolerType: 'Liquid',
      supportedSockets: ['AM4', 'AM5', 'LGA1700'],
      maxTdpWatts: 350,
      heightMm: 68,
      radiatorMm: 360,
      noiseDb: 24.5,
    },
  },
];

async function main(): Promise<void> {
  console.log('Починаю наповнення бази даних RigLab...');

  // 1. Categories
  const categoryMap = new Map<CategorySlug, string>();
  for (const cat of CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        nameUk: cat.nameUk,
        sortOrder: cat.sortOrder,
        icon: cat.icon,
      },
      create: {
        slug: cat.slug,
        nameUk: cat.nameUk,
        sortOrder: cat.sortOrder,
        icon: cat.icon,
      },
    });
    categoryMap.set(cat.slug, record.id);
  }

  // 2. Products (validated with Zod before upsert)
  const productBySku = new Map<string, { id: string; price: number; name: string; sku: string }>();
  for (const item of PRODUCTS) {
    const validatedSpecs = parseProductSpecs(item.categorySlug, item.specs);
    const categoryId = categoryMap.get(item.categorySlug);
    if (!categoryId) {
      throw new Error(`Категорію ${item.categorySlug} не знайдено`);
    }

    const record = await prisma.product.upsert({
      where: { sku: item.sku },
      update: {
        name: item.name,
        brand: item.brand,
        categoryId,
        price: item.price,
        stock: item.stock,
        tdpWatts: item.tdpWatts,
        performanceScore: item.performanceScore,
        imageUrl: item.imageUrl,
        description: item.description,
        specs: validatedSpecs as unknown as Prisma.InputJsonValue,
        isActive: true,
      },
      create: {
        sku: item.sku,
        name: item.name,
        brand: item.brand,
        categoryId,
        price: item.price,
        stock: item.stock,
        tdpWatts: item.tdpWatts,
        performanceScore: item.performanceScore,
        imageUrl: item.imageUrl,
        description: item.description,
        specs: validatedSpecs as unknown as Prisma.InputJsonValue,
        isActive: true,
      },
    });

    productBySku.set(item.sku, {
      id: record.id,
      price: record.price,
      name: record.name,
      sku: record.sku,
    });
  }

  const getProduct = (sku: string) => {
    const p = productBySku.get(sku);
    if (!p) {
      throw new Error(`Товар із SKU ${sku} не знайдено`);
    }
    return p;
  };

  // 3. Users (2 documented demo accounts + 2 realistic Ukrainian customers for reviews)
  const [clientHash, adminHash, extraHash] = await Promise.all([
    bcrypt.hash('Client123!', 10),
    bcrypt.hash('Admin123!', 10),
    bcrypt.hash('RigLabUser2026!', 10),
  ]);

  const clientUser = await prisma.user.upsert({
    where: { email: 'client@riglab.ua' },
    update: {
      name: 'Данило Кравець',
      phone: '+380671234567',
      role: UserRole.USER,
      passwordHash: clientHash,
    },
    create: {
      email: 'client@riglab.ua',
      name: 'Данило Кравець',
      phone: '+380671234567',
      role: UserRole.USER,
      passwordHash: clientHash,
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin@riglab.ua' },
    update: {
      name: 'Адміністратор RigLab',
      phone: '+380670001122',
      role: UserRole.ADMIN,
      passwordHash: adminHash,
    },
    create: {
      email: 'admin@riglab.ua',
      name: 'Адміністратор RigLab',
      phone: '+380670001122',
      role: UserRole.ADMIN,
      passwordHash: adminHash,
    },
  });

  const olenaUser = await prisma.user.upsert({
    where: { email: 'olena.koval@riglab.ua' },
    update: {
      name: 'Олена Коваль',
      phone: '+380932214455',
      role: UserRole.USER,
    },
    create: {
      email: 'olena.koval@riglab.ua',
      name: 'Олена Коваль',
      phone: '+380932214455',
      role: UserRole.USER,
      passwordHash: extraHash,
    },
  });

  const tarasUser = await prisma.user.upsert({
    where: { email: 'taras.melnyk@riglab.ua' },
    update: {
      name: 'Тарас Мельник',
      phone: '+380503398877',
      role: UserRole.USER,
    },
    create: {
      email: 'taras.melnyk@riglab.ua',
      name: 'Тарас Мельник',
      phone: '+380503398877',
      role: UserRole.USER,
      passwordHash: extraHash,
    },
  });

  // 4. Reviews + recompute product rating & reviewsCount
  const seedReviews: { sku: string; userId: string; rating: number; comment: string }[] = [
    {
      sku: 'RL-CPU-005',
      userId: clientUser.id,
      rating: 5,
      comment:
        'Неймовірний процесор для ігор! У парі з RTX 4070 SUPER та Thermalright Peerless Assassin температури не перевищують 72 °C.',
    },
    {
      sku: 'RL-CPU-005',
      userId: tarasUser.id,
      rating: 5,
      comment: 'Стабільний 1% low FPS у всіх сучасних шутерах, споживає зовсім небагато енергії.',
    },
    {
      sku: 'RL-CPU-004',
      userId: olenaUser.id,
      rating: 5,
      comment:
        'Чудовий вхід у платформу AM5. Вбудована графіка виручила, поки чекала на відеокарту.',
    },
    {
      sku: 'RL-CPU-008',
      userId: tarasUser.id,
      rating: 4,
      comment: 'Холодний і швидкий для повсякденної роботи та 1080p-геймінгу, ідеальна ціна.',
    },
    {
      sku: 'RL-MB-005',
      userId: clientUser.id,
      rating: 5,
      comment: 'Зручний BIOS, потужні радіатори на VRM та швидкий Wi-Fi 6E з коробки.',
    },
    {
      sku: 'RL-GPU-006',
      userId: clientUser.id,
      rating: 5,
      comment:
        'Тиха навіть під 100% навантаженням у 1440p. У Blender рендерить утричі швидше за мою попередню карту.',
    },
    {
      sku: 'RL-GPU-006',
      userId: olenaUser.id,
      rating: 5,
      comment: 'Компактна, влізла у корпус без проблем. DLSS 3 працює бездоганно.',
    },
    {
      sku: 'RL-GPU-002',
      userId: tarasUser.id,
      rating: 4,
      comment: 'Економна та холодна відеокарта для 1080p, 115 Вт TDP — великий плюс.',
    },
    {
      sku: 'RL-RAM-007',
      userId: clientUser.id,
      rating: 5,
      comment: 'Профіль AMD EXPO 6000 МГц CL30 завівся з першого разу без жодних збоїв.',
    },
    {
      sku: 'RL-SSD-004',
      userId: olenaUser.id,
      rating: 5,
      comment: 'Швидкість відповідає заявленій (~7400 МБ/с), система завантажується миттєво.',
    },
    {
      sku: 'RL-PSU-006',
      userId: tarasUser.id,
      rating: 5,
      comment: 'Блок живлення абсолютно не чутно, кабель 12VHPWR у комплекті дуже доречний.',
    },
    {
      sku: 'RL-CASE-006',
      userId: clientUser.id,
      rating: 5,
      comment: 'Прекрасна продувність та зручне прокладання кабелів за задньою стінкою.',
    },
    {
      sku: 'RL-COOL-005',
      userId: tarasUser.id,
      rating: 5,
      comment: 'За свої гроші конкурентів просто немає — тримає Ryzen 7 без шуму.',
    },
    {
      sku: 'RL-COOL-008',
      userId: olenaUser.id,
      rating: 5,
      comment: 'Дуже тиха помпа, додатковий вентилятор VRM реально знижує температуру плати.',
    },
  ];

  for (const rev of seedReviews) {
    const product = getProduct(rev.sku);
    await prisma.review.upsert({
      where: {
        productId_userId: {
          productId: product.id,
          userId: rev.userId,
        },
      },
      update: {
        rating: rev.rating,
        comment: rev.comment,
      },
      create: {
        productId: product.id,
        userId: rev.userId,
        rating: rev.rating,
        comment: rev.comment,
      },
    });
  }

  // Recompute aggregate ratings deterministically for all products
  const allReviews = await prisma.review.findMany({
    select: { productId: true, rating: true },
  });
  const ratingsByProduct = new Map<string, number[]>();
  for (const r of allReviews) {
    const list = ratingsByProduct.get(r.productId) ?? [];
    list.push(r.rating);
    ratingsByProduct.set(r.productId, list);
  }

  // Give unreviewed products a realistic baseline catalog rating (4.4 - 4.9) only if 0 reviews
  for (const item of PRODUCTS) {
    const prod = getProduct(item.sku);
    const revs = ratingsByProduct.get(prod.id);
    if (revs && revs.length > 0) {
      const avg = Number((revs.reduce((a, b) => a + b, 0) / revs.length).toFixed(2));
      await prisma.product.update({
        where: { id: prod.id },
        data: { rating: avg, reviewsCount: revs.length },
      });
    } else {
      const baseline = Number((4.4 + (item.performanceScore % 6) * 0.1).toFixed(1));
      await prisma.product.update({
        where: { id: prod.id },
        data: { rating: baseline, reviewsCount: 0 },
      });
    }
  }

  // 5. Saved Builds (2 deterministic builds for client@riglab.ua)
  const savedBuildsSpec: {
    id: string;
    name: string;
    purpose: BuildPurpose;
    estimatedWattage: number;
    slots: Record<CategorySlug, string>;
  }[] = [
    {
      id: 'seed-build-gaming-am5',
      name: 'Ігровий AM5 1440p (Ryzen 7 + RTX 4070 SUPER)',
      purpose: BuildPurpose.GAMING,
      estimatedWattage: 418,
      slots: {
        cpu: 'RL-CPU-005',
        motherboard: 'RL-MB-005',
        gpu: 'RL-GPU-006',
        ram: 'RL-RAM-007',
        storage: 'RL-SSD-004',
        psu: 'RL-PSU-005',
        case: 'RL-CASE-006',
        cooler: 'RL-COOL-005',
      },
    },
    {
      id: 'seed-build-workstation-intel',
      name: 'Робоча станція для 3D та розробки (i7-14700K)',
      purpose: BuildPurpose.WORKSTATION,
      estimatedWattage: 500,
      slots: {
        cpu: 'RL-CPU-009',
        motherboard: 'RL-MB-009',
        gpu: 'RL-GPU-007',
        ram: 'RL-RAM-008',
        storage: 'RL-SSD-005',
        psu: 'RL-PSU-006',
        case: 'RL-CASE-008',
        cooler: 'RL-COOL-009',
      },
    },
  ];

  for (const buildDef of savedBuildsSpec) {
    const slotEntries = Object.entries(buildDef.slots) as [CategorySlug, string][];
    const totalPrice = slotEntries.reduce((sum, [, sku]) => sum + getProduct(sku).price, 0);

    await prisma.savedBuild.upsert({
      where: { id: buildDef.id },
      update: {
        name: buildDef.name,
        purpose: buildDef.purpose,
        totalPrice,
        estimatedWattage: buildDef.estimatedWattage,
        isCompatible: true,
      },
      create: {
        id: buildDef.id,
        userId: clientUser.id,
        name: buildDef.name,
        purpose: buildDef.purpose,
        totalPrice,
        estimatedWattage: buildDef.estimatedWattage,
        isCompatible: true,
      },
    });

    for (const [slot, sku] of slotEntries) {
      const product = getProduct(sku);
      await prisma.savedBuildItem.upsert({
        where: {
          buildId_slot: {
            buildId: buildDef.id,
            slot,
          },
        },
        update: {
          productId: product.id,
          quantity: 1,
        },
        create: {
          buildId: buildDef.id,
          productId: product.id,
          slot,
          quantity: 1,
        },
      });
    }
  }

  // 6. Demo Orders (5 orders across recent dates & statuses for analytics charts)
  const now = new Date();
  const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  const demoOrders: {
    orderNumber: string;
    userId: string | null;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    deliveryMethod: DeliveryMethod;
    deliveryAddress: string;
    paymentMethod: PaymentMethod;
    includeAssembly: boolean;
    status: OrderStatus;
    notes: string | null;
    createdAt: Date;
    items: { sku: string; quantity: number }[];
  }[] = [
    {
      orderNumber: 'RL-2026-0001',
      userId: clientUser.id,
      customerName: 'Данило Кравець',
      customerEmail: 'client@riglab.ua',
      customerPhone: '+380671234567',
      deliveryMethod: DeliveryMethod.PICKUP,
      deliveryAddress: 'м. Львів, вул. Степана Бандери, 12 (шоурум RigLab)',
      paymentMethod: PaymentMethod.CARD_DEMO,
      includeAssembly: true,
      status: OrderStatus.COMPLETED,
      notes: 'Прохання встановити XMP/EXPO профіль перед видачею.',
      createdAt: daysAgo(18),
      items: [
        { sku: 'RL-CPU-004', quantity: 1 },
        { sku: 'RL-MB-004', quantity: 1 },
        { sku: 'RL-GPU-002', quantity: 1 },
        { sku: 'RL-RAM-006', quantity: 1 },
        { sku: 'RL-SSD-002', quantity: 1 },
        { sku: 'RL-PSU-002', quantity: 1 },
        { sku: 'RL-CASE-001', quantity: 1 },
        { sku: 'RL-COOL-001', quantity: 1 },
      ],
    },
    {
      orderNumber: 'RL-2026-0002',
      userId: olenaUser.id,
      customerName: 'Олена Коваль',
      customerEmail: 'olena.koval@riglab.ua',
      customerPhone: '+380932214455',
      deliveryMethod: DeliveryMethod.NOVA_POSHTA,
      deliveryAddress: 'м. Київ, Нова Пошта, відділення №42',
      paymentMethod: PaymentMethod.CARD_DEMO,
      includeAssembly: false,
      status: OrderStatus.COMPLETED,
      notes: null,
      createdAt: daysAgo(12),
      items: [
        { sku: 'RL-GPU-006', quantity: 1 },
        { sku: 'RL-SSD-004', quantity: 1 },
        { sku: 'RL-PSU-005', quantity: 1 },
      ],
    },
    {
      orderNumber: 'RL-2026-0003',
      userId: tarasUser.id,
      customerName: 'Тарас Мельник',
      customerEmail: 'taras.melnyk@riglab.ua',
      customerPhone: '+380503398877',
      deliveryMethod: DeliveryMethod.COURIER,
      deliveryAddress: 'м. Львів, просп. Чорновола, 67, кв. 14',
      paymentMethod: PaymentMethod.COD,
      includeAssembly: true,
      status: OrderStatus.SHIPPED,
      notes: 'Зателефонувати за годину до доставки.',
      createdAt: daysAgo(6),
      items: [
        { sku: 'RL-CPU-005', quantity: 1 },
        { sku: 'RL-MB-005', quantity: 1 },
        { sku: 'RL-GPU-005', quantity: 1 },
        { sku: 'RL-RAM-007', quantity: 1 },
        { sku: 'RL-SSD-003', quantity: 1 },
        { sku: 'RL-PSU-006', quantity: 1 },
        { sku: 'RL-CASE-006', quantity: 1 },
        { sku: 'RL-COOL-005', quantity: 1 },
      ],
    },
    {
      orderNumber: 'RL-2026-0004',
      userId: null,
      customerName: 'Ігор Савченко',
      customerEmail: 'ihor.savchenko@example.ua',
      customerPhone: '+380975551100',
      deliveryMethod: DeliveryMethod.NOVA_POSHTA,
      deliveryAddress: 'м. Івано-Франківськ, Нова Пошта, відділення №7',
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      includeAssembly: false,
      status: OrderStatus.ASSEMBLING,
      notes: 'Гостьове замовлення на апгрейд робочого ПК.',
      createdAt: daysAgo(3),
      items: [
        { sku: 'RL-CPU-008', quantity: 1 },
        { sku: 'RL-MB-007', quantity: 1 },
        { sku: 'RL-RAM-002', quantity: 2 },
        { sku: 'RL-SSD-005', quantity: 1 },
      ],
    },
    {
      orderNumber: 'RL-2026-0005',
      userId: clientUser.id,
      customerName: 'Данило Кравець',
      customerEmail: 'client@riglab.ua',
      customerPhone: '+380671234567',
      deliveryMethod: DeliveryMethod.PICKUP,
      deliveryAddress: 'м. Львів, вул. Степана Бандери, 12 (шоурум RigLab)',
      paymentMethod: PaymentMethod.CARD_DEMO,
      includeAssembly: false,
      status: OrderStatus.NEW,
      notes: 'Планую забрати сьогодні після 17:00.',
      createdAt: daysAgo(1),
      items: [
        { sku: 'RL-COOL-008', quantity: 1 },
        { sku: 'RL-CASE-007', quantity: 1 },
      ],
    },
  ];

  for (const orderDef of demoOrders) {
    const subtotal = orderDef.items.reduce(
      (sum, item) => sum + getProduct(item.sku).price * item.quantity,
      0,
    );
    const assemblyFee = orderDef.includeAssembly ? ASSEMBLY_FEE_UAH : 0;
    const totalAmount = subtotal + assemblyFee;

    const existingOrder = await prisma.order.findUnique({
      where: { orderNumber: orderDef.orderNumber },
      select: { id: true },
    });

    if (!existingOrder) {
      await prisma.order.create({
        data: {
          orderNumber: orderDef.orderNumber,
          userId: orderDef.userId,
          customerName: orderDef.customerName,
          customerEmail: orderDef.customerEmail,
          customerPhone: orderDef.customerPhone,
          deliveryMethod: orderDef.deliveryMethod,
          deliveryAddress: orderDef.deliveryAddress,
          paymentMethod: orderDef.paymentMethod,
          includeAssembly: orderDef.includeAssembly,
          assemblyFee,
          subtotal,
          totalAmount,
          status: orderDef.status,
          notes: orderDef.notes,
          createdAt: orderDef.createdAt,
          items: {
            create: orderDef.items.map((item) => {
              const prod = getProduct(item.sku);
              return {
                productId: prod.id,
                productNameSnapshot: prod.name,
                skuSnapshot: prod.sku,
                unitPrice: prod.price,
                quantity: item.quantity,
              };
            }),
          },
        },
      });
    }
  }

  const [catCount, prodCount, userCount, revCount, buildCount, orderCount] = await Promise.all([
    prisma.category.count(),
    prisma.product.count(),
    prisma.user.count(),
    prisma.review.count(),
    prisma.savedBuild.count(),
    prisma.order.count(),
  ]);

  console.log(
    `RigLab seed завершено: категорій=${catCount}, товарів=${prodCount}, користувачів=${userCount}, відгуків=${revCount}, збірок=${buildCount}, замовлень=${orderCount}`,
  );
}

main()
  .catch((error) => {
    console.error('Помилка під час seed БД:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
