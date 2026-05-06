import { create } from 'zustand';
import { DemoUser } from '../types';
import { authService } from '../services/authService';

interface AuthState {
  user: DemoUser | null;
  login: (userId: string, pin: string) => Promise<DemoUser | null>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  login: async (userId, pin) => {
    const result = await authService.login(userId, pin);
    if (result) set({ user: result });
    return result;
  },
  logout: () => {
    authService.logout();
    set({ user: null });
  },
}));
