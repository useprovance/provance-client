import { useState } from "react";
import { Plus, Minus } from "lucide-react";

const faqs = [
   { q: "What does Provance actually do?", a: "You describe what you want to accomplish. Provance finds the best available service or protocol for it and executes the task on your behalf. You do not need to know which tool is cheapest, fastest, or most reliable. That is what Provance figures out." },
   { q: "Why not just use the tools I already know?", a: "You can. But the tools you know are probably not the only options available. New services launch constantly that offer better rates, lower fees, or faster execution. Most people never find out because searching takes time they do not have. Provance keeps up so you do not have to." },
   { q: "What can I use it for?", a: "Swapping tokens, earning yield, providing liquidity, transferring value on Stellar. Describe what you want in plain language and Provance handles the rest. You do not need to understand the underlying protocols." },
   { q: "How do payments work?", a: "You approve a USDC spending cap on Stellar once. Agents charge per task from that allowance. You can see every charge and revoke access at any time." },
   { q: "Do I need DeFi experience?", a: "No. The whole point is that you should not need to become an expert in every protocol just to get a task done. Describe your goal in plain language and Provance takes it from there." },
   { q: "What blockchain does Provance support?", a: "Provance currently runs on Stellar. It works with the leading DEXes, lending protocols, and yield strategies on the network, and routes your task to whichever one fits best." },
];

const STRIPE = {
   backgroundImage: "repeating-linear-gradient(-45deg, var(--sand) 0, var(--sand) 1px, transparent 0, transparent 50%)",
   backgroundSize: "6px 6px",
   opacity: 0.12,
};

function AccordionItem({ q, a }: { q: string; a: string }) {
   const [open, setOpen] = useState(false);
   return (
      <div className="border border-sand-mid/10">
         <button
            onClick={() => setOpen(!open)}
            className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left bg-ink-dark hover:bg-ink-heavy transition-colors cursor-pointer"
         >
            <span className="text-sand text-sm font-medium">{q}</span>
            {open ? <Minus size={16} className="text-sand/50 flex-shrink-0" /> : <Plus size={16} className="text-sand/50 flex-shrink-0" />}
         </button>
         {open && (
            <div className="px-6 py-4 bg-ink-heavy">
               <p className="text-sand/60 text-sm leading-relaxed">{a}</p>
            </div>
         )}
         <div className="h-[6px] w-full relative">
            <div className="absolute inset-0" style={STRIPE} />
         </div>
      </div>
   );
}

export default function Faq() {
   return (
      <section id="faq" className="w-full bg-ink max-w-7xl mx-auto">
         <div className="w-full border border-sand-mid/10 bg-ink-dark">
            <div className="flex items-stretch border-b border-sand-mid/10">
               <div className="flex items-center gap-2 py-3 px-6 flex-shrink-0">
                  <div className="w-2 h-2 rounded-full bg-orange flex-shrink-0" />
                  <span className="text-sand text-xs font-mono uppercase">FAQ</span>
               </div>
               <div className="flex-1 relative">
                  <div className="absolute inset-0" style={{ ...STRIPE, opacity: 0.18 }} />
               </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-0">
               <div className="flex flex-col justify-between p-8 sm:p-12 border-b lg:border-b-0 lg:border-r border-sand-mid/10">
                  <h2 className="font-geist text-4xl sm:text-5xl font-normal text-sand leading-tight">
                     Frequently asked<br />questions
                  </h2>

                  <div className="mt-16 flex flex-col gap-4">
                     <div>
                        <p className="text-sand text-xs font-bold tracking-widest uppercase">Want to know more?</p>
                        <p className="text-sand text-xs font-bold tracking-widest uppercase">Read about what we are building</p>
                     </div>
                     <div className="h-px bg-sand-mid/20 w-full" />
                     <div className="flex items-center justify-between gap-4">
                        <p className="text-sand/50 text-sm max-w-xs">
                           Learn more about Provance, what we are building, and why we are building it.
                        </p>
                        <a
                           href="/about"
                           className="flex-shrink-0 px-6 py-3 bg-sand text-ink-dark text-xs font-bold tracking-widest hover:bg-sand-light transition-colors"
                           style={{ clipPath: "polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px)" }}
                        >
                           LEARN MORE
                        </a>
                     </div>
                  </div>
               </div>

               <div className="flex flex-col p-6 sm:p-8 gap-3">
                  {faqs.map((item) => (
                     <AccordionItem key={item.q} q={item.q} a={item.a} />
                  ))}
               </div>
            </div>
         </div>
      </section>
   );
}
