import {
  CATEGORY_SLUGS,
  PSU_BASE_WATTS,
  PSU_RESERVE_FACTOR,
  type CategorySlug,
  type PowerSummaryDto,
} from '@riglab/shared';
import { getPsuSpecs, type EngineBuildSlots } from './types.js';

const RESERVE_FACTOR_TENTHS = Math.round(PSU_RESERVE_FACTOR * 10);

export function roundUpToNearest50(watts: number): number {
  if (watts <= 0) {
    return 0;
  }
  return Math.ceil(watts / 50) * 50;
}

export function calculatePower(slots: EngineBuildSlots): PowerSummaryDto {
  const breakdown: Partial<Record<CategorySlug, number>> = {};
  let componentsWatts = 0;
  let hasAnyComponent = false;

  for (const slug of CATEGORY_SLUGS) {
    const product = slots[slug];
    if (!product) {
      continue;
    }
    hasAnyComponent = true;
    if (slug !== 'psu' && product.tdpWatts > 0) {
      breakdown[slug] = product.tdpWatts;
      componentsWatts += product.tdpWatts;
    }
  }

  const baseWatts = hasAnyComponent ? PSU_BASE_WATTS : 0;
  const totalWatts = componentsWatts + baseWatts;
  const recommendedPsuWatts = hasAnyComponent
    ? Math.ceil((totalWatts * RESERVE_FACTOR_TENTHS) / 500) * 50
    : 0;

  const selectedPsuWatts = slots.psu ? getPsuSpecs(slots.psu).wattage : null;
  const loadPercent =
    selectedPsuWatts && selectedPsuWatts > 0 && totalWatts > 0
      ? Math.round((totalWatts / selectedPsuWatts) * 100)
      : selectedPsuWatts && totalWatts === 0
        ? 0
        : null;

  return {
    totalWatts,
    baseWatts,
    recommendedPsuWatts,
    selectedPsuWatts,
    loadPercent,
    breakdown,
  };
}
