import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, X, ChevronLeft, ChevronRight, ExternalLink, Wallet, Zap } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { agentService, type Agent } from "@/services/agent.service";
import { extractActions, getChainName, truncateAddress } from "@/utils/agent.utils";
import { useEditorStore } from "@/stores/editor.store";
import { TRIGGERS } from "@/data/triggers.data";

type View = "list" | "triggers" | "agent";

export function AddAgentModal() {
   const { isModalOpen, closeModal, addAgentNode } = useEditorStore();
   const [search, setSearch] = useState("");
   const [view, setView] = useState<View>("list");
   const [selected, setSelected] = useState<Agent | null>(null);

   const { data: agents = [], isLoading } = useQuery({
      queryKey: ["agents", "explore"],
      queryFn: () => agentService.exploreAll(),
      enabled: isModalOpen,
   });

   const filtered = agents.filter((a) =>
      !search || a.name.toLowerCase().includes(search.toLowerCase())
   );

   const actions = selected ? extractActions(selected.services) : [];
   const chainName = selected ? getChainName(selected.chain_id) : "";
   const webEndpoint = selected?.services.web?.endpoint;

   const reset = () => { setView("list"); setSelected(null); setSearch(""); };

   const handleSelectAction = (action: typeof actions[number]) => {
      if (!selected) return;
      addAgentNode(
         { agentId: selected.id, label: selected.name, image_url: selected.image_url },
         {
            key: action.key,
            label: action.name,
            endpoint: action.endpoint,
            x402: !!action.x402,
            payment: action.payment ? {
               amount: action.payment.amount,
               token: action.payment.token,
               recipient: (action.payment as { recipient?: string }).recipient,
               capital_from: (action.payment as { capital_from?: string }).capital_from,
            } : undefined,
         }
      );
   };

   const handleSelectTrigger = (id: string, label: string) => {
      addAgentNode(
         { agentId: id, label, image_url: null },
         { key: id, label }
      );
   };

   return (
      <Dialog open={isModalOpen} onOpenChange={(o) => { if (!o) { closeModal(); reset(); } }}>
         <DialogContent
            aria-describedby={undefined}
            className="bg-[#141414] border border-white/10 p-0 gap-0 flex flex-col sm:max-w-[480px] max-h-[85vh] [&>button]:hidden overflow-hidden"
         >
            <DialogTitle className="sr-only">
               {view === "triggers" ? "Choose trigger" : view === "agent" ? selected?.name : "Add node"}
            </DialogTitle>

            {view === "list" && (
               <>
                  <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/8 shrink-0">
                     <p className="text-[14px] font-semibold text-white font-manrope">Add node</p>
                     <button
                        onClick={closeModal}
                        className="w-7 h-7 rounded-full bg-white/6 hover:bg-white/12 flex items-center justify-center text-white/60 hover:text-white transition-colors cursor-pointer"
                     >
                        <X size={13} strokeWidth={2} />
                     </button>
                  </div>

                  <div className="px-4 py-2.5 border-b border-white/8 shrink-0">
                     <div className="flex items-center gap-2 bg-white/5 border border-white/8 px-3 py-2">
                        <Search size={13} strokeWidth={1.5} className="text-white/50 shrink-0" />
                        <input
                           autoFocus
                           type="text"
                           placeholder="Search agents..."
                           value={search}
                           onChange={(e) => setSearch(e.target.value)}
                           className="flex-1 bg-transparent text-[13px] text-white placeholder:text-white/40 outline-none"
                        />
                     </div>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.15)_transparent]">
                     {/* Triggers row */}
                     {!search && (
                        <div className="p-2 border-b border-white/8">
                           <button
                              onClick={() => setView("triggers")}
                              className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-white/5 transition-colors cursor-pointer text-left rounded-sm"
                           >
                              <div className="w-9 h-9 rounded-full bg-white/8 flex items-center justify-center shrink-0">
                                 <Zap size={16} strokeWidth={1.5} className="text-white" fill="currentColor" />
                              </div>
                              <div className="flex-1 min-w-0">
                                 <p className="text-[13px] font-medium text-white leading-tight">Triggers</p>
                                 <p className="text-[11px] text-white/50 mt-0.5">Choose how this workflow starts</p>
                              </div>
                              <ChevronRight size={13} strokeWidth={1.5} className="text-white/25 shrink-0" />
                           </button>
                        </div>
                     )}

                     {/* Agents */}
                     {!isLoading && filtered.length > 0 && (
                        <p className="text-[10px] font-mono uppercase tracking-widest text-white/40 px-4 pt-3 pb-1">Agents</p>
                     )}
                     {isLoading ? (
                        <div className="p-2 flex flex-col gap-0.5">
                           {[1, 2, 3, 4].map((i) => (
                              <div key={i} className="flex items-center gap-3 px-3 py-2.5">
                                 <div className="w-9 h-9 rounded-full bg-white/5 animate-pulse shrink-0" />
                                 <div className="flex flex-col gap-1.5 flex-1">
                                    <div className="h-3 w-28 rounded bg-white/8 animate-pulse" />
                                    <div className="h-2.5 w-44 rounded bg-white/5 animate-pulse" />
                                 </div>
                              </div>
                           ))}
                        </div>
                     ) : filtered.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 gap-2">
                           <p className="text-[13px] text-white/50">No agents found</p>
                           <p className="text-[11px] text-white/40">Add agents from the Agents page first</p>
                        </div>
                     ) : (
                        <div className="p-2 flex flex-col gap-0.5">
                           {filtered.map((agent) => (
                              <button
                                 key={agent.id}
                                 onClick={() => { setSelected(agent); setView("agent"); }}
                                 className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-white/5 transition-colors cursor-pointer text-left rounded-sm"
                              >
                                 <div className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center shrink-0 overflow-hidden">
                                    {agent.image_url ? (
                                       <img src={agent.image_url} alt={agent.name} className="w-full h-full object-contain p-1" />
                                    ) : (
                                       <span className="text-white/40 text-sm">◈</span>
                                    )}
                                 </div>
                                 <div className="flex-1 min-w-0">
                                    <p className="text-[13px] font-medium text-white leading-tight truncate">{agent.name}</p>
                                    {agent.description && (
                                       <p className="text-[11px] text-white/50 mt-0.5 line-clamp-1">{agent.description}</p>
                                    )}
                                 </div>
                              </button>
                           ))}
                        </div>
                     )}
                  </div>
               </>
            )}

            {view === "triggers" && (
               <>
                  <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/8 shrink-0">
                     <button
                        onClick={() => setView("list")}
                        className="flex items-center gap-1.5 text-[13px] text-white/60 hover:text-white transition-colors cursor-pointer"
                     >
                        <ChevronLeft size={14} strokeWidth={2} />
                        Back
                     </button>
                     <button
                        onClick={closeModal}
                        className="w-7 h-7 rounded-full bg-white/6 hover:bg-white/12 flex items-center justify-center text-white/60 hover:text-white transition-colors cursor-pointer"
                     >
                        <X size={13} strokeWidth={2} />
                     </button>
                  </div>

                  <div className="px-6 pt-5 pb-6 flex flex-col gap-2">
                     <p className="text-[17px] font-semibold text-white font-manrope mb-3">Choose a trigger</p>
                     {TRIGGERS.map((t) => {
                        const Icon = t.icon;
                        return (
                           <button
                              key={t.id}
                              onClick={() => handleSelectTrigger(t.id, t.label)}
                              className="w-full flex items-start gap-3 px-3 py-3 bg-white/4 border border-white/6 hover:bg-white/7 hover:border-white/12 transition-colors cursor-pointer text-left group rounded-sm"
                           >
                              <div className="w-8 h-8 flex items-center justify-center shrink-0 mt-0.5">
                                 <Icon size={18} strokeWidth={1.5} className="text-white" />
                              </div>
                              <div className="flex-1 min-w-0">
                                 <p className="text-[13px] font-medium text-white leading-tight">{t.label}</p>
                                 <p className="text-[11px] text-white/55 mt-0.5 leading-relaxed">{t.description}</p>
                              </div>
                              <ChevronRight size={13} strokeWidth={1.5} className="text-white/25 group-hover:text-white/60 shrink-0 transition-colors mt-0.5" />
                           </button>
                        );
                     })}
                  </div>
               </>
            )}

            {view === "agent" && selected && (
               <>
                  <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/8 shrink-0">
                     <button
                        onClick={() => { setView("list"); setSelected(null); }}
                        className="flex items-center gap-1.5 text-[13px] text-white/60 hover:text-white transition-colors cursor-pointer"
                     >
                        <ChevronLeft size={14} strokeWidth={2} />
                        Back
                     </button>
                     <button
                        onClick={closeModal}
                        className="w-7 h-7 rounded-full bg-white/6 hover:bg-white/12 flex items-center justify-center text-white/60 hover:text-white transition-colors cursor-pointer"
                     >
                        <X size={13} strokeWidth={2} />
                     </button>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.2)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/20 [&::-webkit-scrollbar-track]:bg-transparent">
                     <div className="px-6 pt-5 pb-6 flex flex-col gap-5">

                        <div className="flex items-center gap-3">
                           <div className="w-12 h-12 bg-[#1e1e1e] border border-white/10 rounded-full flex items-center justify-center shrink-0 overflow-hidden">
                              {selected.image_url ? (
                                 <img src={selected.image_url} alt={selected.name} className="w-full h-full object-contain p-1.5" />
                              ) : (
                                 <span className="text-white/40 text-xl">◈</span>
                              )}
                           </div>
                           <div className="flex-1 min-w-0">
                              <p className="text-[11px] text-white/50 font-mono uppercase tracking-widest mb-0.5">{chainName}</p>
                              <p className="text-[17px] font-semibold text-white leading-tight font-manrope truncate">{selected.name}</p>
                           </div>
                        </div>

                        <div>
                           {selected.description && (
                              <p className="text-[13px] text-white/60 leading-relaxed">{selected.description}</p>
                           )}
                           <div className="flex items-center gap-2 mt-3 flex-wrap">
                              <span className="flex items-center gap-1.5 text-[12px] font-medium text-white/70 px-2.5 py-1 bg-white/5">
                                 <span className={`w-2 h-2 rounded-full shrink-0 ${selected.is_active ? "bg-emerald-400" : "bg-sand/30"}`} />
                                 {selected.is_active ? "Active" : "Inactive"}
                              </span>
                              {selected.supported_protocols.map((p) => (
                                 <span key={p} className="text-[10px] font-mono uppercase tracking-widest text-white/60 px-2.5 py-1 bg-white/5">
                                    {p}
                                 </span>
                              ))}
                           </div>
                        </div>

                        <div className="border-t border-white/8 pt-4 flex flex-col gap-3">
                           <div>
                              <p className="text-[11px] font-mono uppercase tracking-widest text-white/50 mb-1">Owner</p>
                              <p className="text-[12px] text-white/70 font-mono break-all">{selected.owner_address}</p>
                           </div>
                           {selected.agent_wallet && (
                              <div>
                                 <p className="text-[11px] font-mono uppercase tracking-widest text-white/50 mb-1">Agent wallet</p>
                                 <div className="flex items-center gap-1.5">
                                    <Wallet size={11} strokeWidth={1.5} className="text-white/40 shrink-0" />
                                    <p className="text-[12px] text-white/70 font-mono">{truncateAddress(selected.agent_wallet)}</p>
                                 </div>
                              </div>
                           )}
                        </div>

                        {actions.length > 0 && (
                           <div className="flex flex-col gap-2">
                              <p className="text-[11px] font-mono uppercase tracking-widest text-white/50 mb-1">Actions</p>
                              {actions.map((action) => (
                                 <button
                                    key={action.key}
                                    onClick={() => handleSelectAction(action)}
                                    className="w-full flex items-start gap-3 px-3 py-3 bg-white/4 border border-white/6 hover:bg-white/7 hover:border-white/12 transition-colors cursor-pointer text-left group"
                                 >
                                    <span className={`mt-0.5 text-[9px] font-mono font-bold tracking-wider px-1.5 py-0.5 shrink-0 ${action.method === "GET" ? "bg-sky-500/10 text-sky-400" : "bg-emerald-500/10 text-emerald-400"}`}>
                                       {action.method}
                                    </span>
                                    <div className="flex-1 min-w-0">
                                       <p className="text-[13px] font-medium text-white leading-tight">{action.name}</p>
                                       {action.description && (
                                          <p className="text-[11px] text-white/55 mt-0.5 line-clamp-2 leading-relaxed">{action.description}</p>
                                       )}
                                       {action.payment && (
                                          <div className="flex items-center gap-1.5 mt-1.5">
                                             <span className="text-[9px] font-mono font-bold tracking-wider px-2 py-1 bg-white/6 text-white/55 ring-1 ring-white/10 ring-offset-1 ring-offset-[#141414]">x402</span>
                                             <span className="text-[9px] font-mono font-bold tracking-wider px-2 py-1 bg-white/6 text-white/75 ring-1 ring-white/10 ring-offset-1 ring-offset-[#141414]">${action.payment.amount} {action.payment.token}</span>
                                          </div>
                                       )}
                                    </div>
                                    <ChevronRight size={13} strokeWidth={1.5} className="text-white/25 group-hover:text-white/60 shrink-0 transition-colors mt-0.5" />
                                 </button>
                              ))}
                           </div>
                        )}

                        {webEndpoint && (
                           <a
                              href={webEndpoint}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 text-[12px] text-white/50 hover:text-white/80 transition-colors"
                           >
                              <ExternalLink size={12} strokeWidth={1.5} />
                              <span className="truncate">{webEndpoint}</span>
                           </a>
                        )}
                     </div>
                  </div>
               </>
            )}
         </DialogContent>
      </Dialog>
   );
}
