import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface WalletStore {
  // Stellar address currently connected in this browser session
  connectedStellarAddress: string | null;
  setStellarAddress: (address: string) => void;
  clearStellarAddress: () => void;
}

export const useWalletStore = create<WalletStore>()(
  persist(
    (set) => ({
      connectedStellarAddress: null,
      setStellarAddress: (address) => set({ connectedStellarAddress: address }),
      clearStellarAddress: () => set({ connectedStellarAddress: null }),
    }),
    { name: 'provance-wallet' }
  )
);
