import type { CategorySlug } from './constants.js';

export type MemoryType = 'DDR4' | 'DDR5';
export type FormFactor = 'ATX' | 'mATX' | 'Mini-ITX';
export type StorageType = 'SSD' | 'HDD';
export type StorageInterface = 'NVMe_M2' | 'SATA';
export type PsuModular = 'Full' | 'Semi' | 'Non';
export type PsuFormFactor = 'ATX' | 'SFX';
export type CoolerType = 'Air' | 'Liquid';

export interface CpuSpecs {
  socket: string;
  cores: number;
  threads: number;
  baseClockGhz: number;
  boostClockGhz: number;
  memorySupport: MemoryType[];
  hasIntegratedGpu: boolean;
  architecture: string;
}

export interface MotherboardSpecs {
  socket: string;
  chipset: string;
  formFactor: FormFactor;
  memoryType: MemoryType;
  ramSlots: number;
  maxRamGb: number;
  m2Slots: number;
  sataPorts: number;
}

export interface GpuSpecs {
  vramGb: number;
  memoryType: string;
  lengthMm: number;
  recommendedPsuWatts: number;
  pcieVersion: string;
  outputs: string;
}

export interface RamSpecs {
  memoryType: MemoryType;
  capacityGb: number;
  modules: number;
  speedMhz: number;
  latency: string;
}

export interface StorageSpecs {
  storageType: StorageType;
  interface: StorageInterface;
  capacityGb: number;
  readSpeedMb: number;
  writeSpeedMb: number;
  formFactor: string;
}

export interface PsuSpecs {
  wattage: number;
  efficiency: string;
  modular: PsuModular;
  formFactor: PsuFormFactor;
}

export interface CaseSpecs {
  supportedFormFactors: FormFactor[];
  maxGpuLengthMm: number;
  maxCoolerHeightMm: number;
  maxRadiatorMm: number;
  includedFans: number;
  color: string;
}

export interface CoolerSpecs {
  coolerType: CoolerType;
  supportedSockets: string[];
  maxTdpWatts: number;
  heightMm: number;
  radiatorMm?: number;
  noiseDb: number;
}

export interface ProductSpecsMap {
  cpu: CpuSpecs;
  motherboard: MotherboardSpecs;
  gpu: GpuSpecs;
  ram: RamSpecs;
  storage: StorageSpecs;
  psu: PsuSpecs;
  case: CaseSpecs;
  cooler: CoolerSpecs;
}

export type ProductSpecs = ProductSpecsMap[CategorySlug];
