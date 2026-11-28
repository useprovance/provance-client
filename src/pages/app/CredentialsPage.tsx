import { useState } from "react";
import { KeyRound, Trash2, Plus, X, Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { credentialService, type Credential } from "@/services/credential.service";
import { agentService, type ProvanceAction } from "@/services/agent.service";
import { FormSelector } from "@/components/ui/form-selector";


function AddCredentialModal({ onClose }: { onClose: () => void }) {
   const queryClient = useQueryClient();
   const [selectedAgentId, setSelectedAgentId] = useState("");
   const [selectedActionKey, setSelectedActionKey] = useState("");
   const [selectedParam, setSelectedParam] = useState("");
   const [value, setValue] = useState("");
   const [showValue, setShowValue] = useState(false);

   const { data: agents = [] } = useQuery({
      queryKey: ["agents-explore"],
      queryFn: () => agentService.exploreAll(),
   });

   const selectedAgent = agents.find(a => a.id === selectedAgentId);

   const actionEntries = selectedAgent
      ? Object.entries(selectedAgent.services).filter(([key]) => key !== "web")
      : [];

   const selectedActionSvc = selectedAgent && selectedActionKey
      ? selectedAgent.services[selectedActionKey] as ProvanceAction | undefined
      : undefined;
   const params = selectedActionSvc?.config?.flatMap(tab => tab.fields ?? []) ?? [];

   const agentOptions = agents.map(a => ({
      value: a.id,
      label: a.name,
      icon: a.image_url ?? undefined,
   }));

   const actionOptions = actionEntries.map(([key, svc]) => ({
      value: key,
      label: (svc as ProvanceAction).name ?? key,
      icon: selectedAgent?.image_url ?? undefined,
   }));

   const paramOptions = params.map(p => ({ value: p.key, label: p.label }));

   const mutation = useMutation({
      mutationFn: () => {
         const param = params.find(p => p.key === selectedParam);
         const name = `${selectedAgent?.name} · ${selectedActionSvc?.name ?? selectedActionKey} · ${param?.label ?? selectedParam}`;
         return credentialService.add(name, value.trim(), {
            agent_id: selectedAgent!.agent_id,
            action_key: selectedActionKey,
            param_key: selectedParam,
         });
      },
      onSuccess: () => {
         void queryClient.invalidateQueries({ queryKey: ["credentials"] });
         toast.success("Credential saved");
         onClose();
      },
      onError: (err: Error) => toast.error(err.message ?? "Failed to save"),
   });

   const canSubmit = selectedAgentId && selectedActionKey && selectedParam && value.trim();

   return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
         <div className="w-full max-w-md bg-[#141414] border border-white/10 rounded-lg flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
               <p className="text-[15px] font-semibold text-white font-manrope">Add Credential</p>
               <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer">
                  <X size={14} strokeWidth={2} className="text-white/70" />
               </button>
            </div>

            <div className="p-5 flex flex-col gap-4">
               <FormSelector
                  label="Agent / Service"
                  value={selectedAgentId}
                  onChange={v => { setSelectedAgentId(v); setSelectedActionKey(""); setSelectedParam(""); }}
                  options={agentOptions}
                  placeholder="Select an agent or service..."
               />

               <FormSelector
                  label="Action / Tool"
                  value={selectedActionKey}
                  onChange={v => { setSelectedActionKey(v); setSelectedParam(""); }}
                  options={actionOptions}
                  placeholder="Select an action..."
                  disabled={!selectedAgentId || actionOptions.length === 0}
               />

               <FormSelector
                  label="Parameter"
                  value={selectedParam}
                  onChange={setSelectedParam}
                  options={paramOptions}
                  placeholder="Select a parameter..."
                  disabled={!selectedActionKey || paramOptions.length === 0}
               />

               <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-widest text-white/60">Value</label>
                  <div className="flex items-stretch bg-[#0c0c0c] border border-[#2a2a2a] focus-within:border-white/30">
                     <input
                        value={value}
                        onChange={e => setValue(e.target.value)}
                        type={showValue ? "text" : "password"}
                        placeholder="Paste your secret here"
                        className="flex-1 bg-transparent text-[13px] text-white placeholder:text-white/20 px-3 py-3 outline-none"
                     />
                     <button
                        type="button"
                        onClick={() => setShowValue(v => !v)}
                        className="px-3 border-l border-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
                     >
                        {showValue ? <EyeOff size={15} strokeWidth={1.5} /> : <Eye size={15} strokeWidth={1.5} />}
                     </button>
                  </div>
               </div>
            </div>

            <div className="flex gap-2 justify-end px-5 pb-5">
               <button
                  onClick={onClose}
                  className="px-4 py-2 text-[12px] text-white/50 hover:text-white border border-white/10 hover:border-white/20 transition-colors cursor-pointer"
               >
                  Cancel
               </button>
               <button
                  onClick={() => mutation.mutate()}
                  disabled={!canSubmit || mutation.isPending}
                  className="flex items-center gap-2 bg-sand hover:bg-sand-light disabled:opacity-40 text-ink-dark text-[12px] font-bold px-5 py-2 transition-colors cursor-pointer"
                  style={{ clipPath: "polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)" }}
               >
                  {mutation.isPending ? "Saving…" : "Save"}
               </button>
            </div>
         </div>
      </div>
   );
}

function ReadonlyField({ label, icon, value }: { label: string; icon?: string; value: string }) {
   return (
      <div className="flex flex-col gap-1.5">
         <label className="text-[11px] font-mono uppercase tracking-widest text-white/60">{label}</label>
         <div className="flex items-center gap-2.5 bg-[#0c0c0c] border border-[#2a2a2a] px-3 py-3 select-none">
            {icon && <img src={icon} alt="" className="w-4 h-4 object-cover shrink-0" />}
            <span className="text-[13px] text-white/60 flex-1 truncate">{value}</span>
         </div>
      </div>
   );
}

function ViewCredentialModal({ agentName, agentImage, actionName, paramLabel, onClose }: {
   agentName: string;
   agentImage: string | null;
   actionName: string;
   paramLabel: string;
   onClose: () => void;
}) {
   return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
         <div className="w-full max-w-md bg-[#141414] border border-white/10 rounded-lg flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
               <p className="text-[15px] font-semibold text-white font-manrope">Credential</p>
               <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer">
                  <X size={14} strokeWidth={2} className="text-white/70" />
               </button>
            </div>

            <div className="p-5 flex flex-col gap-4">
               <ReadonlyField label="Agent / Service" icon={agentImage ?? undefined} value={agentName} />
               <ReadonlyField label="Action / Tool" icon={agentImage ?? undefined} value={actionName} />
               <ReadonlyField label="Parameter" value={paramLabel} />

               <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-widest text-white/60">Value</label>
                  <div className="flex items-center bg-[#0c0c0c] border border-[#2a2a2a] px-3 py-3 select-none">
                     <span className="text-[16px] text-white/30 tracking-[0.2em]">••••••••••••</span>
                  </div>
               </div>
            </div>

            <div className="flex gap-2 justify-end px-5 pb-5">
               <button
                  onClick={onClose}
                  className="px-4 py-2 text-[12px] text-white/50 hover:text-white border border-white/10 hover:border-white/20 transition-colors cursor-pointer"
               >
                  Close
               </button>
            </div>
         </div>
      </div>
   );
}

function CredentialCard({ agentName, agentImage, actionName, paramLabel, onDelete, onClick }: {
   agentName: string;
   agentImage: string | null;
   actionName: string;
   paramLabel: string;
   onDelete: () => void;
   onClick: () => void;
}) {
   return (
      <div
         onClick={onClick}
         className="flex items-center gap-4 px-5 py-4 border border-white/8 bg-[#161616] rounded-lg cursor-pointer hover:border-white/15 transition-colors"
      >
         <div className="w-11 h-11 flex items-center justify-center shrink-0">
            {agentImage ? (
               <img src={agentImage} alt={agentName} className="w-full h-full object-cover" />
            ) : (
               <KeyRound size={16} strokeWidth={1.5} className="text-white/40" />
            )}
         </div>

         <div className="flex-1 min-w-0">
            <p className="text-[13px] font-medium text-white truncate">{agentName}</p>
            <p className="text-[11px] text-white/40 mt-0.5 truncate uppercase tracking-wider">
               {actionName} · {paramLabel}
            </p>
         </div>

         <button
            onClick={e => { e.stopPropagation(); onDelete(); }}
            className="w-8 h-8 flex items-center justify-center text-white/60 hover:text-red-400 transition-colors cursor-pointer shrink-0"
         >
            <Trash2 size={15} strokeWidth={1.5} />
         </button>
      </div>
   );
}


function CredentialCardWithData({ credential, onDelete }: { credential: Credential; onDelete: () => void }) {
   const [viewing, setViewing] = useState(false);

   const { data: agents = [] } = useQuery({
      queryKey: ["agents-explore"],
      queryFn: () => agentService.exploreAll(),
      staleTime: Infinity,
   });

   const agent = agents.find(a => a.agent_id === credential.agent_id || a.id === credential.agent_id);
   const action = agent && credential.action_key ? agent.services[credential.action_key] as ProvanceAction | undefined : undefined;
   const param = action?.config?.flatMap(t => t.fields ?? []).find(f => f.key === credential.param_key);

   const agentName = agent?.name ?? credential.name;
   const agentImage = agent?.image_url ?? null;
   const actionName = action?.name ?? credential.action_key ?? "—";
   const paramLabel = param?.label ?? credential.param_key ?? "Secret";

   return (
      <>
         {viewing && (
            <ViewCredentialModal
               agentName={agentName}
               agentImage={agentImage}
               actionName={actionName}
               paramLabel={paramLabel}
               onClose={() => setViewing(false)}
            />
         )}
         <CredentialCard
            agentName={agentName}
            agentImage={agentImage}
            actionName={actionName}
            paramLabel={paramLabel}
            onDelete={onDelete}
            onClick={() => setViewing(true)}
         />
      </>
   );
}

export default function CredentialsPage() {
   const queryClient = useQueryClient();
   const [showModal, setShowModal] = useState(false);

   const { data: credentials = [] } = useQuery({
      queryKey: ["credentials"],
      queryFn: () => credentialService.list(),
   });

   const removeMutation = useMutation({
      mutationFn: (id: string) => credentialService.remove(id),
      onSuccess: () => {
         void queryClient.invalidateQueries({ queryKey: ["credentials"] });
         toast.success("Credential removed");
      },
      onError: () => toast.error("Failed to remove"),
   });

   return (
      <>
         {showModal && <AddCredentialModal onClose={() => setShowModal(false)} />}

         <div className="p-8 h-full overflow-y-auto">
            <div className="flex items-center gap-2.5">
               <div className="flex size-9 items-center justify-center rounded-full bg-white/8 shrink-0">
                  <KeyRound className="size-4 text-white/60" />
               </div>
               <h1 className="text-2xl font-semibold text-white font-manrope">Credentials</h1>
            </div>

            <div className="mt-5 flex items-center justify-between gap-4">
               <p className="text-[13px] text-white/40">Secrets your agents use to authenticate actions in workflows.</p>
               <button
                  onClick={() => setShowModal(true)}
                  className="flex items-center gap-2 bg-sand hover:bg-sand-light text-ink-dark text-[12px] font-bold px-5 py-2 shrink-0 transition-colors cursor-pointer"
                  style={{ clipPath: "polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)" }}
               >
                  <Plus size={13} strokeWidth={2.5} />
                  Add Credential
               </button>
            </div>

            <div className="mt-6">
               {credentials.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-4 py-24 border border-dashed border-sand/10">
                     <p className="text-[13px] text-sand/30">No credentials saved yet</p>
                     <button
                        onClick={() => setShowModal(true)}
                        className="flex items-center gap-2 bg-sand hover:bg-sand-light text-ink-dark text-[12px] font-bold px-5 py-2 transition-colors cursor-pointer"
                        style={{ clipPath: "polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)" }}
                     >
                        <Plus size={13} strokeWidth={2.5} />
                        Add your first credential
                     </button>
                  </div>
               ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                     {credentials.map((c: Credential) => (
                        <CredentialCardWithData
                           key={c.id}
                           credential={c}
                           onDelete={() => removeMutation.mutate(c.id)}
                        />
                     ))}
                  </div>
               )}
            </div>
         </div>
      </>
   );
}
