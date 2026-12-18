import { create } from 'zustand';
import { ASSEMBLY_FEE_UAH, type ProductDto } from '@riglab/shared';

const STORAGE_KEY = 'riglab-cart';

export interface CartItem {
  product: ProductDto;
  quantity: number;
}

interface StoredCart {
  items: CartItem[];
  includeAssembly: boolean;
}

function loadCart(): StoredCart {
  if (typeof window === 'undefined') return { items: [], includeAssembly: false };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { items: [], includeAssembly: false };
    const parsed = JSON.parse(raw) as Partial<StoredCart>;
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      includeAssembly: Boolean(parsed.includeAssembly),
    };
  } catch {
    return { items: [], includeAssembly: false };
  }
}

function saveCart(state: StoredCart): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

interface CartState {
  items: CartItem[];
  includeAssembly: boolean;
  addItem: (product: ProductDto, quantity?: number) => { added: boolean; reason?: string };
  addManyItems: (products: ProductDto[], withAssembly?: boolean) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  setIncludeAssembly: (include: boolean) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getSubtotal: () => number;
  getTotal: () => number;
}

const initial = loadCart();

export const useCartStore = create<CartState>((set, get) => ({
  items: initial.items,
  includeAssembly: initial.includeAssembly,

  addItem: (product, quantity = 1) => {
    if (product.stock <= 0) {
      return { added: false, reason: 'Товару наразі немає в наявності' };
    }
    const items = [...get().items];
    const existingIndex = items.findIndex((entry) => entry.product.id === product.id);
    if (existingIndex >= 0) {
      const current = items[existingIndex]!;
      const nextQty = Math.min(product.stock, current.quantity + quantity);
      items[existingIndex] = { product, quantity: nextQty };
    } else {
      items.push({ product, quantity: Math.min(product.stock, Math.max(1, quantity)) });
    }
    saveCart({ items, includeAssembly: get().includeAssembly });
    set({ items });
    return { added: true };
  },

  addManyItems: (products, withAssembly) => {
    const items = [...get().items];
    for (const product of products) {
      if (product.stock <= 0) continue;
      const idx = items.findIndex((entry) => entry.product.id === product.id);
      if (idx >= 0) {
        const current = items[idx]!;
        items[idx] = { product, quantity: Math.min(product.stock, current.quantity + 1) };
      } else {
        items.push({ product, quantity: 1 });
      }
    }
    const nextAssembly = withAssembly !== undefined ? withAssembly : get().includeAssembly;
    saveCart({ items, includeAssembly: nextAssembly });
    set({ items, includeAssembly: nextAssembly });
  },

  updateQuantity: (productId, quantity) => {
    const items = get()
      .items.map((entry) => {
        if (entry.product.id !== productId) return entry;
        const clamped = Math.max(1, Math.min(entry.product.stock, quantity));
        return { ...entry, quantity: clamped };
      })
      .filter((entry) => entry.quantity > 0);
    saveCart({ items, includeAssembly: get().includeAssembly });
    set({ items });
  },

  removeItem: (productId) => {
    const items = get().items.filter((entry) => entry.product.id !== productId);
    saveCart({ items, includeAssembly: get().includeAssembly });
    set({ items });
  },

  setIncludeAssembly: (include) => {
    saveCart({ items: get().items, includeAssembly: include });
    set({ includeAssembly: include });
  },

  clearCart: () => {
    saveCart({ items: [], includeAssembly: false });
    set({ items: [], includeAssembly: false });
  },

  getTotalItems: () => get().items.reduce((sum, entry) => sum + entry.quantity, 0),
  getSubtotal: () =>
    get().items.reduce((sum, entry) => sum + entry.product.price * entry.quantity, 0),
  getTotal: () => {
    const subtotal = get().getSubtotal();
    if (subtotal === 0) return 0;
    return subtotal + (get().includeAssembly ? ASSEMBLY_FEE_UAH : 0);
  },
}));
