import { create } from 'zustand';
import {
  CATEGORY_SLUGS,
  type AutoBuildPurpose,
  type BuildSlotsInput,
  type BuildValidationResultDto,
  type CategorySlug,
  type ProductDto,
} from '@riglab/shared';
import { configuratorApi } from '../services/api';

const STORAGE_KEY = 'riglab-configurator-slots';

export type ConfiguratorSlots = Partial<Record<CategorySlug, ProductDto>>;

export interface AutoBuildBannerInfo {
  purpose: AutoBuildPurpose;
  requestedBudget: number;
  totalPrice: number;
  remainingBudget: number;
  overallScore: number;
  explanation: string;
}

function loadSlots(): ConfiguratorSlots {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as ConfiguratorSlots;
  } catch {
    return {};
  }
}

function saveSlots(slots: ConfiguratorSlots): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slots));
}

export function slotsToIdMap(slots: ConfiguratorSlots): BuildSlotsInput {
  const result: BuildSlotsInput = {};
  for (const slug of CATEGORY_SLUGS) {
    const item = slots[slug];
    if (item) {
      result[slug] = item.id;
    }
  }
  return result;
}

interface ConfiguratorState {
  slots: ConfiguratorSlots;
  validation: BuildValidationResultDto | null;
  isValidating: boolean;
  validationError: string | null;
  autoBuildInfo: AutoBuildBannerInfo | null;
  setSlot: (slot: CategorySlug, product: ProductDto) => void;
  clearSlot: (slot: CategorySlug) => void;
  setAllSlots: (
    slots: ConfiguratorSlots,
    precomputedValidation?: BuildValidationResultDto,
    autoBuildInfo?: AutoBuildBannerInfo | null,
  ) => void;
  dismissAutoBuildInfo: () => void;
  resetBuild: () => void;
  validateCurrentBuild: () => Promise<void>;
  getSelectedCount: () => number;
  getTotalPrice: () => number;
}

export const useConfiguratorStore = create<ConfiguratorState>((set, get) => ({
  slots: loadSlots(),
  validation: null,
  isValidating: false,
  validationError: null,
  autoBuildInfo: null,

  setSlot: (slot, product) => {
    const next: ConfiguratorSlots = { ...get().slots, [slot]: product };
    saveSlots(next);
    set({ slots: next, autoBuildInfo: null });
    void get().validateCurrentBuild();
  },

  clearSlot: (slot) => {
    const next: ConfiguratorSlots = { ...get().slots };
    delete next[slot];
    saveSlots(next);
    set({ slots: next, autoBuildInfo: null });
    void get().validateCurrentBuild();
  },

  setAllSlots: (slots, precomputedValidation, autoBuildInfo = null) => {
    saveSlots(slots);
    set({
      slots,
      validation: precomputedValidation ?? null,
      validationError: null,
      autoBuildInfo,
    });
    if (!precomputedValidation) {
      void get().validateCurrentBuild();
    }
  },

  dismissAutoBuildInfo: () => set({ autoBuildInfo: null }),

  resetBuild: () => {
    saveSlots({});
    set({ slots: {}, validation: null, validationError: null, autoBuildInfo: null });
  },

  validateCurrentBuild: async () => {
    const idMap = slotsToIdMap(get().slots);
    if (Object.keys(idMap).length === 0) {
      set({ validation: null, isValidating: false, validationError: null });
      return;
    }

    set({ isValidating: true, validationError: null });
    try {
      const res = await configuratorApi.validate(idMap);
      set({ validation: res.data, isValidating: false });
    } catch (err) {
      set({
        isValidating: false,
        validationError: err instanceof Error ? err.message : 'Помилка перевірки сумісності',
      });
    }
  },

  getSelectedCount: () => Object.values(get().slots).filter(Boolean).length,

  getTotalPrice: () =>
    Object.values(get().slots).reduce((sum, item) => sum + (item ? item.price : 0), 0),
}));
