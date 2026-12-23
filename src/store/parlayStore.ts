import { create } from 'zustand';
import type { ParlayLeg } from '@/types/parlay';

interface ParlayStore {
  legs: ParlayLeg[];
  addLeg: (leg: ParlayLeg) => void;
  removeLeg: (legId: string) => void;
  clearParlay: () => void;
  getTotalOdds: () => number;
  getPotentialPayout: (stake: number) => number;
  getImpliedProbability: () => number;
}

export const useParlayStore = create<ParlayStore>((set, get) => ({
  legs: [],

  addLeg: (leg: ParlayLeg) => {
    set((state) => {
      // Cek apakah leg dengan ID sama sudah ada
      const exists = state.legs.some(l => l.id === leg.id);
      if (exists) {
        // Replace leg yang lama
        return {
          legs: state.legs.map(l => l.id === leg.id ? leg : l),
        };
      }
      // Tambah leg baru
      return { legs: [...state.legs, leg] };
    });
  },

  removeLeg: (legId: string) => {
    set((state) => ({
      legs: state.legs.filter(leg => leg.id !== legId),
    }));
  },

  clearParlay: () => {
    set({ legs: [] });
  },

  getTotalOdds: () => {
    const { legs } = get();
    if (legs.length === 0) return 1;

    // Kalikan semua odds (decimal odds)
    return legs.reduce((total, leg) => total * leg.odds, 1);
  },

  getPotentialPayout: (stake: number) => {
    const totalOdds = get().getTotalOdds();
    return stake * totalOdds;
  },

  getImpliedProbability: () => {
    const { legs } = get();
    if (legs.length === 0) return 0;

    // Kalikan semua implied probability
    const totalProb = legs.reduce((prob, leg) => {
      const impliedProb = 1 / leg.odds;
      return prob * impliedProb;
    }, 1);

    return totalProb * 100; // Convert ke persentase
  },
}));