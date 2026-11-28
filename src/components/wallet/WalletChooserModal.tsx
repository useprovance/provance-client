import { useState } from "react";
import { X, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { StellarWalletsKit } from "@creit.tech/stellar-wallets-kit/sdk";
import { defaultModules } from "@creit.tech/stellar-wallets-kit/modules/utils";

interface WalletChooserModalProps {
   open: boolean;
   onOpenChange: (open: boolean) => void;
   onEvmSelect: () => void;
   onStellarConnect: (address: string) => void;
}

export function WalletChooserModal({ open, onOpenChange, onEvmSelect, onStellarConnect }: WalletChooserModalProps) {
   const [connectingStellar, setConnectingStellar] = useState(false);

   async function handleStellar() {
      onOpenChange(false);
      setConnectingStellar(true);
      try {
         StellarWalletsKit.init({ modules: defaultModules() });
         const { address } = await StellarWalletsKit.authModal();
         onStellarConnect(address);
      } catch {
         // user cancelled or error — do nothing
      } finally {
         setConnectingStellar(false);
      }
   }

   function handleEvm() {
      onOpenChange(false);
      onEvmSelect();
   }

   return (
      <Dialog open={open} onOpenChange={onOpenChange}>
         <DialogContent
            aria-describedby={undefined}
            className="bg-[#141414] border border-white/10 p-0 gap-0 flex flex-col sm:max-w-[460px] [&>button]:hidden"
         >
            <DialogTitle className="sr-only">Add wallet</DialogTitle>

            <div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
               <p className="text-[15px] font-semibold text-white font-manrope">Add wallet</p>
               <button
                  onClick={() => onOpenChange(false)}
                  className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
               >
                  <X size={14} strokeWidth={2} className="text-white/70" />
               </button>
            </div>

            <div className="p-5 flex flex-col gap-3">
               <p className="text-[13px] text-white/40 mb-1">Choose the network for your wallet</p>

               {/* EVM */}
               <button
                  onClick={handleEvm}
                  className="flex items-center gap-4 w-full text-left px-5 py-4 rounded-lg border border-white/8 bg-white/3 hover:bg-white/6 hover:border-white/15 transition-all cursor-pointer group"
               >
                  <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 overflow-hidden">
                     <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="40" height="40">
                        <g fill="none" fillRule="evenodd">
                           <circle cx="16" cy="16" r="16" fill="#627EEA"/>
                           <g fill="#FFF" fillRule="nonzero">
                              <path fillOpacity=".602" d="M16.498 4v8.87l7.497 3.35z"/>
                              <path d="M16.498 4L9 16.22l7.498-3.35z"/>
                              <path fillOpacity=".602" d="M16.498 21.968v6.027L24 17.616z"/>
                              <path d="M16.498 27.995v-6.028L9 17.616z"/>
                              <path fillOpacity=".2" d="M16.498 20.573l7.497-4.353-7.497-3.348z"/>
                              <path fillOpacity=".602" d="M9 16.22l7.498 4.353v-7.701z"/>
                           </g>
                        </g>
                     </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                     <p className="text-[14px] font-semibold text-white">EVM Wallet</p>
                     <p className="text-[12px] text-white/40 mt-0.5">Ethereum, Base, and other EVM networks</p>
                  </div>
                  <div className="w-5 h-5 rounded-full border border-white/15 group-hover:border-sand group-hover:bg-sand/10 transition-all shrink-0" />
               </button>

               {/* Stellar */}
               <button
                  onClick={handleStellar}
                  disabled={connectingStellar}
                  className="flex items-center gap-4 w-full text-left px-5 py-4 rounded-lg border border-white/8 bg-white/3 hover:bg-white/6 hover:border-white/15 transition-all cursor-pointer group disabled:opacity-50 disabled:cursor-not-allowed"
               >
                  <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0">
                     <img src="/icons/stellar-xlm-logo.svg" alt="Stellar" className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                     <p className="text-[14px] font-semibold text-white">Stellar Wallet</p>
                     <p className="text-[12px] text-white/40 mt-0.5">Freighter, Lobstr, xBull, and others</p>
                  </div>
                  {connectingStellar ? (
                     <Loader2 size={16} className="animate-spin text-white/40 shrink-0" />
                  ) : (
                     <div className="w-5 h-5 rounded-full border border-white/15 group-hover:border-sand group-hover:bg-sand/10 transition-all shrink-0" />
                  )}
               </button>
            </div>
         </DialogContent>
      </Dialog>
   );
}
