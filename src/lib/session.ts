import { create } from 'zustand';
import type { User } from './types';

export const useSession = create<{ user: User | null; allowSignup: boolean; ready: boolean }>(() => ({
  user: null,
  allowSignup: true,
  ready: false,
}));
