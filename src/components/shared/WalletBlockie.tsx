import makeBlockie from "ethereum-blockies-base64";

function EvmBadge() {
   return (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="20" height="20">
         <circle cx="16" cy="16" r="16" fill="#627EEA" />
         <g fill="#FFF" fillRule="nonzero">
            <path fillOpacity=".602" d="M16.498 4v8.87l7.497 3.35z" />
            <path d="M16.498 4L9 16.22l7.498-3.35z" />
            <path fillOpacity=".602" d="M16.498 21.968v6.027L24 17.616z" />
            <path d="M16.498 27.995v-6.028L9 17.616z" />
            <path fillOpacity=".2" d="M16.498 20.573l7.497-4.353-7.497-3.348z" />
            <path fillOpacity=".602" d="M9 16.22l7.498 4.353v-7.701z" />
         </g>
      </svg>
   );
}

function StellarBadge() {
   return <img src="/icons/stellar-xlm-logo.svg" alt="Stellar" className="w-3.5 h-3.5" />;
}

export function WalletBlockie({ address, size = 48, chain }: { address: string; size?: number; chain?: string }) {
   const src = makeBlockie(address) as string;
   const isStellar = chain === "stellar";

   return (
      <div className="relative shrink-0" style={{ width: size, height: size }}>
         <img
            src={src}
            alt={address}
            width={size}
            height={size}
            className="rounded-md"
            style={{ imageRendering: "pixelated", width: size, height: size }}
         />
         <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-white flex items-center justify-center overflow-hidden">
            {isStellar ? <StellarBadge /> : <EvmBadge />}
         </div>
      </div>
   );
}
