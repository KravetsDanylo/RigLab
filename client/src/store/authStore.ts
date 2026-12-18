import { create } from 'zustand';
import type { UserDto } from '@riglab/shared';
import { authApi } from '../services/api';

const STORAGE_KEY = 'riglab-auth';

interface StoredAuth {
  token: string;
  user: UserDto;
}

function loadStoredAuth(): StoredAuth | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAuth>;
    if (typeof parsed.token === 'string' && parsed.user && typeof parsed.user.id === 'string') {
      return { token: parsed.token, user: parsed.user };
    }
    return null;
  } catch {
    return null;
  }
}

function persistAuth(auth: StoredAuth | null): void {
  if (typeof window === 'undefined') return;
  if (auth) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
  } else {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}

interface AuthState {
  token: string | null;
  user: UserDto | null;
  setSession: (token: string, user: UserDto) => void;
  logout: () => void;
  refreshMe: () => Promise<void>;
}

const initial = loadStoredAuth();

export const useAuthStore = create<AuthState>((set, get) => ({
  token: initial?.token ?? null,
  user: initial?.user ?? null,

  setSession: (token, user) => {
    persistAuth({ token, user });
    set({ token, user });
  },

  logout: () => {
    persistAuth(null);
    set({ token: null, user: null });
  },

  refreshMe: async () => {
    const token = get().token;
    if (!token) return;
    try {
      const res = await authApi.me(token);
      persistAuth({ token, user: res.data });
      set({ user: res.data });
    } catch {
      persistAuth(null);
      set({ token: null, user: null });
    }
  },
}));
