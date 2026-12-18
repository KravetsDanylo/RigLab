import { create } from 'zustand';
import { MAX_COMPARE_ITEMS, type CategorySlug, type ProductDto } from '@riglab/shared';

const STORAGE_KEY = 'riglab-compare';

function loadCompare(): ProductDto[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ProductDto[]) : [];
  } catch {
    return [];
  }
}

function saveCompare(items: ProductDto[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

interface CompareState {
  items: ProductDto[];
  toggleProduct: (product: ProductDto) => {
    status: 'added' | 'removed' | 'replaced_category' | 'limit_reached';
    message: string;
  };
  removeProduct: (productId: string) => void;
  clearCompare: () => void;
  getCategory: () => CategorySlug | null;
}

export const useCompareStore = create<CompareState>((set, get) => ({
  items: loadCompare(),

  toggleProduct: (product) => {
    const current = get().items;
    const exists = current.some((p) => p.id === product.id);
    if (exists) {
      const next = current.filter((p) => p.id !== product.id);
      saveCompare(next);
      set({ items: next });
      return { status: 'removed', message: `${product.name} прибрано з порівняння` };
    }

    const activeCategory = current[0]?.categorySlug ?? null;
    if (activeCategory && activeCategory !== product.categorySlug) {
      const next = [product];
      saveCompare(next);
      set({ items: next });
      return {
        status: 'replaced_category',
        message: `Список порівняння переключено на категорію «${product.categoryNameUk}»`,
      };
    }

    if (current.length >= MAX_COMPARE_ITEMS) {
      return {
        status: 'limit_reached',
        message: `У порівнянні може бути не більше ${MAX_COMPARE_ITEMS} товарів одночасно`,
      };
    }

    const next = [...current, product];
    saveCompare(next);
    set({ items: next });
    return { status: 'added', message: `${product.name} додано до порівняння` };
  },

  removeProduct: (productId) => {
    const next = get().items.filter((p) => p.id !== productId);
    saveCompare(next);
    set({ items: next });
  },

  clearCompare: () => {
    saveCompare([]);
    set({ items: [] });
  },

  getCategory: () => get().items[0]?.categorySlug ?? null,
}));
