import { useState } from "react";
import { X, Copy, Check } from "lucide-react";
import { useEditorStore } from "@/stores/editor.store";
import { TRIGGERS } from "@/data/triggers.data";

export function TriggerConfigSheet() {
   const { isConfigOpen, configNodeId, nodes, closeConfig } = useEditorStore();
   const [copied, setCopied] = useState(false);

   const node = nodes.find(n => n.id === configNodeId);
   const nodeData = node?.data;

   if (!isConfigOpen || !nodeData || nodeData.type !== "trigger") return null;

   const trigger = TRIGGERS.find(t => t.id === nodeData.nodeId) ?? TRIGGERS[0];
   const Icon = trigger.icon;
   const webhookUrl = nodeData.config?.webhookUrl as string | undefined;

   const handleCopy = async () => {
      if (!webhookUrl) return;
      await navigator.clipboard.writeText(webhookUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
   };

   return (
      <div className="absolute top-0 right-0 h-full w-[380px] bg-[#141414] border-l border-[#2a2a2a] flex flex-col z-20">
         {/* Header */}
         <div className="flex items-center gap-2 px-5 py-4 border-b border-[#2a2a2a]">
            <div className="w-10 h-10 flex items-center justify-center shrink-0 overflow-hidden">
               <Icon size={40} strokeWidth={1} className="text-white/80" />
            </div>
            <div className="flex-1 min-w-0">
               <p className="text-[15px] font-semibold text-white truncate">{nodeData.label}</p>
               <p className="text-[11px] text-white/40 truncate">{trigger.label}</p>
            </div>
            <button
               onClick={closeConfig}
               className="w-7 h-7 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
               <X size={13} strokeWidth={2} className="text-white/60" />
            </button>
         </div>

         {/* Content */}
         <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-4">
            {trigger.id === "trigger/manual" && (
               <div className="flex flex-col gap-2">
                  <p className="text-[13px] text-white/60 leading-relaxed">
                     This workflow starts when you click the Run button. No configuration needed.
                  </p>
               </div>
            )}

            {trigger.id === "trigger/webhook" && (
               <div className="flex flex-col gap-3">
                  <p className="text-[13px] text-white/60 leading-relaxed">
                     Send a POST request to this URL to start the workflow. The request body is passed as input to the next node.
                  </p>

                  {webhookUrl ? (
                     <div className="flex flex-col gap-1.5">
                        <p className="text-[11px] font-mono uppercase tracking-widest text-white/40">Webhook URL</p>
                        <div className="flex items-center gap-2 bg-white/5 border border-white/8 px-3 py-2.5 rounded-sm">
                           <p className="flex-1 text-[12px] font-mono text-white/80 break-all leading-relaxed">{webhookUrl}</p>
                           <button
                              onClick={handleCopy}
                              className="shrink-0 w-7 h-7 flex items-center justify-center rounded text-white/40 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                           >
                              {copied ? <Check size={13} strokeWidth={2} className="text-emerald-400" /> : <Copy size={13} strokeWidth={1.5} />}
                           </button>
                        </div>
                        <p className="text-[11px] text-white/35 leading-relaxed">
                           Give this URL to any external service. Each POST triggers one workflow run.
                        </p>
                     </div>
                  ) : (
                     <div className="flex items-center gap-2 text-[12px] text-white/40">
                        <div className="w-3 h-3 rounded-full border border-white/20 animate-pulse" />
                        Generating webhook URL...
                     </div>
                  )}
               </div>
            )}

            {trigger.id === "trigger/schedule" && (
               <p className="text-[13px] text-white/60 leading-relaxed">
                  Schedule configuration coming soon.
               </p>
            )}
         </div>
      </div>
   );
}
