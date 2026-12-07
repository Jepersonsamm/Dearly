import { create } from 'zustand';
import { api } from '@/lib/api';
import { setAppLanguage } from '@/lib/i18n';
import { Profile, Subscription } from '@/types';

interface AuthState {
  profile: Profile | null;
  subscription: Subscription | null;
  initialized: boolean;
  loading: boolean;
  init: () => Promise<void>;
  setProfile: (profile: Profile | null) => void;
  refreshSubscription: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  profile: null,
  subscription: null,
  initialized: false,
  loading: true,

  init: async () => {
    set({ loading: true });
    try {
      if (typeof window !== 'undefined' && window.location.pathname === '/reset-password') {
        set({ profile: null, subscription: null, initialized: true, loading: false });
        return;
      }
      const profile = await api.getSessionProfile();
      let subscription: Subscription | null = null;
      if (profile) {
        await setAppLanguage(profile.preferred_language);
        subscription = await api.getUserSubscription(profile.id);
      }
      set({ profile, subscription, initialized: true, loading: false });
    } catch {
      set({ profile: null, subscription: null, initialized: true, loading: false });
    }
  },

  setProfile: (profile) => {
    set({ profile });
    if (profile) {
      setAppLanguage(profile.preferred_language);
      api.getUserSubscription(profile.id).then((subscription) => set({ subscription }));
    } else {
      set({ subscription: null });
    }
  },

  refreshSubscription: async () => {
    const profile = get().profile;
    if (!profile) return;
    const subscription = await api.getUserSubscription(profile.id);
    set({ subscription });
  },

  signOut: async () => {
    await api.signOut();
    set({ profile: null, subscription: null });
  },
}));
