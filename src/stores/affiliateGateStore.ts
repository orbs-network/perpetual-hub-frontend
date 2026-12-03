import { create } from "zustand";

export const useAffiliateGateStore = create<{
  requested: boolean;
  continuation: (() => void) | null;
  request: () => void;
  setContinuation: (continuation: () => void) => void;
  dismiss: () => void;
  complete: () => void;
}>((set, get) => ({
  requested: false,
  continuation: null,
  request: () => set({ requested: true, continuation: null }),
  setContinuation: (continuation) => set({ continuation }),
  dismiss: () => set({ requested: false, continuation: null }),
  complete: () => {
    const continuation = get().continuation;
    set({ requested: false, continuation: null });
    continuation?.();
  },
}));
