import { create } from "zustand";

export const useAffiliateGateStore = create<{
  requestedFor: string | null;
  continuation: (() => void) | null;
  request: (address: string) => void;
  setContinuation: (continuation: () => void) => void;
  dismiss: () => void;
  complete: () => void;
}>((set, get) => ({
  requestedFor: null,
  continuation: null,
  request: (address) => set({ requestedFor: address.toLowerCase(), continuation: null }),
  setContinuation: (continuation) => set({ continuation }),
  dismiss: () => set({ requestedFor: null, continuation: null }),
  complete: () => {
    const continuation = get().continuation;
    set({ requestedFor: null, continuation: null });
    continuation?.();
  },
}));
