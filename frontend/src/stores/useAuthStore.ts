import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '../types';
import { api } from '../api/client';

export interface ExtendedUser extends User {
  hasOnboarded?: boolean;
}

interface AuthState {
  user: ExtendedUser | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  login: (user: ExtendedUser, token: string) => void;
  logout: () => void;
  fetchMe: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  setHydrated: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isHydrated: false,
      login: (user, token) => {
        localStorage.setItem('access_token', token);
        set({ user, isAuthenticated: true });
      },
      logout: () => {
        localStorage.removeItem('access_token');
        set({ user: null, isAuthenticated: false });
      },
      fetchMe: async () => {
        try {
          const response = await api.get('/auth/me');
          if (response.success && response.data) {
            set({ user: response.data, isAuthenticated: true });
          }
        } catch (error) {
          console.error("Failed to fetch me", error);
        }
      },
      completeOnboarding: async () => {
        try {
          await api.patch('/auth/me/onboarding');
          const user = get().user;
          if (user) {
            set({ user: { ...user, hasOnboarded: true } });
          }
        } catch (error) {
          console.error("Failed to complete onboarding", error);
        }
      },
      setHydrated: () => {
        set({ isHydrated: true });
      }
    }),
    {
      name: 'ecovision-auth',
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      }
    }
  )
);
