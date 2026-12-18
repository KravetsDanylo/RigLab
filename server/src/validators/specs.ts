import { z } from 'zod';
import type { CategorySlug, ProductSpecs } from '@riglab/shared';

const memoryTypeSchema = z.enum(['DDR4', 'DDR5']);
const formFactorSchema = z.enum(['ATX', 'mATX', 'Mini-ITX']);

export const cpuSpecsSchema = z.object({
  socket: z.string().min(2, 'Вкажіть сокет процесора'),
  cores: z.number().int().positive('Кількість ядер має бути додатною'),
  threads: z.number().int().positive('Кількість потоків має бути додатною'),
  baseClockGhz: z.number().positive('Вкажіть базову частоту (ГГц)'),
  boostClockGhz: z.number().positive('Вкажіть максимальну частоту (ГГц)'),
  memorySupport: z.array(memoryTypeSchema).min(1, 'Вкажіть підтримуваний тип пам’яті'),
  hasIntegratedGpu: z.boolean(),
  architecture: z.string().min(2, 'Вкажіть архітектуру процесора'),
});

export const motherboardSpecsSchema = z.object({
  socket: z.string().min(2, 'Вкажіть сокет материнської плати'),
  chipset: z.string().min(2, 'Вкажіть чипсет'),
  formFactor: formFactorSchema,
  memoryType: memoryTypeSchema,
  ramSlots: z.number().int().min(1).max(8),
  maxRamGb: z.number().int().positive(),
  m2Slots: z.number().int().min(0),
  sataPorts: z.number().int().min(0),
});

export const gpuSpecsSchema = z.object({
  vramGb: z.number().int().positive('Вкажіть обсяг відеопам’яті (ГБ)'),
  memoryType: z.string().min(2, 'Вкажіть тип відеопам’яті'),
  lengthMm: z.number().int().positive('Вкажіть довжину відеокарти (мм)'),
  recommendedPsuWatts: z.number().int().positive('Вкажіть рекомендовану потужність БЖ'),
  pcieVersion: z.string().min(2),
  outputs: z.string().min(2),
});

export const ramSpecsSchema = z.object({
  memoryType: memoryTypeSchema,
  capacityGb: z.number().int().positive('Вкажіть обсяг ОЗП (ГБ)'),
  modules: z.number().int().min(1).max(8),
  speedMhz: z.number().int().positive('Вкажіть частоту (МГц)'),
  latency: z.string().min(2),
});

export const storageSpecsSchema = z.object({
  storageType: z.enum(['SSD', 'HDD']),
  interface: z.enum(['NVMe_M2', 'SATA']),
  capacityGb: z.number().int().positive('Вкажіть обсяг накопичувача (ГБ)'),
  readSpeedMb: z.number().int().positive(),
  writeSpeedMb: z.number().int().positive(),
  formFactor: z.string().min(2),
});

export const psuSpecsSchema = z.object({
  wattage: z.number().int().min(300, 'Потужність БЖ має бути не менше 300 Вт'),
  efficiency: z.string().min(2),
  modular: z.enum(['Full', 'Semi', 'Non']),
  formFactor: z.enum(['ATX', 'SFX']),
});

export const caseSpecsSchema = z.object({
  supportedFormFactors: z.array(formFactorSchema).min(1),
  maxGpuLengthMm: z.number().int().positive(),
  maxCoolerHeightMm: z.number().int().positive(),
  maxRadiatorMm: z.number().int().min(0),
  includedFans: z.number().int().min(0),
  color: z.string().min(2),
});

export const coolerSpecsSchema = z.object({
  coolerType: z.enum(['Air', 'Liquid']),
  supportedSockets: z.array(z.string().min(2)).min(1),
  maxTdpWatts: z.number().int().positive(),
  heightMm: z.number().int().positive(),
  radiatorMm: z.number().int().positive().optional(),
  noiseDb: z.number().positive(),
});

export const specsSchemaByCategory = {
  cpu: cpuSpecsSchema,
  motherboard: motherboardSpecsSchema,
  gpu: gpuSpecsSchema,
  ram: ramSpecsSchema,
  storage: storageSpecsSchema,
  psu: psuSpecsSchema,
  case: caseSpecsSchema,
  cooler: coolerSpecsSchema,
} as const;

export function parseProductSpecs(categorySlug: CategorySlug, rawSpecs: unknown): ProductSpecs {
  return specsSchemaByCategory[categorySlug].parse(rawSpecs);
}
