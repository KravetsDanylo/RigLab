import type {
  CaseSpecs,
  CategorySlug,
  CoolerSpecs,
  CpuSpecs,
  GpuSpecs,
  MotherboardSpecs,
  ProductDto,
  PsuSpecs,
  RamSpecs,
  StorageSpecs,
} from '@riglab/shared';

export type EngineProduct = ProductDto;
export type EngineBuildSlots = Partial<Record<CategorySlug, EngineProduct>>;

export function getCpuSpecs(product: EngineProduct): CpuSpecs {
  return product.specs as CpuSpecs;
}

export function getMotherboardSpecs(product: EngineProduct): MotherboardSpecs {
  return product.specs as MotherboardSpecs;
}

export function getGpuSpecs(product: EngineProduct): GpuSpecs {
  return product.specs as GpuSpecs;
}

export function getRamSpecs(product: EngineProduct): RamSpecs {
  return product.specs as RamSpecs;
}

export function getStorageSpecs(product: EngineProduct): StorageSpecs {
  return product.specs as StorageSpecs;
}

export function getPsuSpecs(product: EngineProduct): PsuSpecs {
  return product.specs as PsuSpecs;
}

export function getCaseSpecs(product: EngineProduct): CaseSpecs {
  return product.specs as CaseSpecs;
}

export function getCoolerSpecs(product: EngineProduct): CoolerSpecs {
  return product.specs as CoolerSpecs;
}
