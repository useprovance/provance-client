import { useNavigate } from "react-router";
import { MoreHorizontal, Trash2, Globe, Boxes, Pencil, MessageCircle } from "lucide-react";
import {
   DropdownMenu,
   DropdownMenuContent,
   DropdownMenuItem,
   DropdownMenuSeparator,
   DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Workflow, WorkflowNode } from "@/services/workflow.service";

function NodeIcon({ node }: { node: WorkflowNode }) {
   if (!node.image_url) return null;
   return (
      <div className="w-12 h-12 rounded bg-[#222] border border-white/10 flex items-center justify-center overflow-hidden">
         <img src={node.image_url} alt={node.label} className="w-8 h-8 object-contain" />
      </div>
   );
}

interface WorkflowCardProps {
   workflow: Workflow;
   onDelete?: (id: string) => void;
   onRename?: (id: string, currentName: string) => void;
}

export function WorkflowCard({ workflow, onDelete, onRename }: WorkflowCardProps) {
   const navigate = useNavigate();
   const nodes = workflow.canvas.nodes.filter(n => n.image_url).slice(0, 6);
   const hasNodes = nodes.length > 0;

   return (
      <div
         onClick={() => navigate(`/app/workflows/${workflow.id}`)}
         className="flex flex-col bg-[#141414] hover:bg-[#181818] border border-[#222] hover:border-[#2e2e2e] transition-colors overflow-hidden group rounded-md cursor-pointer"
      >
         {/* Canvas preview */}
         <div className="relative h-52 overflow-hidden">
            <div
               className="absolute inset-0"
               style={{
                  backgroundImage: workflow.published
                     ? "radial-gradient(circle, rgba(0,0,0,0.2) 1px, transparent 1px)"
                     : "radial-gradient(circle, rgba(227,216,197,0.12) 1px, transparent 1px)",
                  backgroundSize: "6px 6px",
                  backgroundColor: workflow.published ? "#d95e28" : "#141414",
               }}
            />

            <div className="absolute top-2 right-2 z-10" onClick={e => e.stopPropagation()}>
               <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                     <button className="w-7 h-7 rounded-full flex items-center justify-center bg-[#1a1a1a] border border-[#333] text-white/60 hover:text-white transition-colors cursor-pointer">
                        <MoreHorizontal size={13} strokeWidth={1.5} />
                     </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44 bg-[#1c1c1c] border border-[#2a2a2a] p-1">
                     <DropdownMenuItem className="cursor-pointer px-3 py-2 text-[13px] text-white/60 focus:text-white focus:bg-white/5 gap-2.5 [&_svg]:!size-[14px]">
                        <MessageCircle strokeWidth={1.5} />
                        Open in chat
                     </DropdownMenuItem>
                     <DropdownMenuItem
                        onClick={() => onRename?.(workflow.id, workflow.name)}
                        className="cursor-pointer px-3 py-2 text-[13px] text-white/60 focus:text-white focus:bg-white/5 gap-2.5 [&_svg]:!size-[14px]"
                     >
                        <Pencil strokeWidth={1.5} />
                        Rename
                     </DropdownMenuItem>
                     <DropdownMenuSeparator className="bg-white/6 my-1" />
                     <DropdownMenuItem
                        onClick={() => onDelete?.(workflow.id)}
                        className="cursor-pointer px-3 py-2 text-[13px] text-red-400/70 focus:text-red-400 focus:bg-red-400/8 gap-2.5 [&_svg]:!size-[14px]"
                     >
                        <Trash2 strokeWidth={1.5} />
                        Delete
                     </DropdownMenuItem>
                  </DropdownMenuContent>
               </DropdownMenu>
            </div>

            <div className="absolute inset-0 flex items-center justify-center">
               {hasNodes ? (
                  <div className="grid grid-cols-3 gap-4 px-6">
                     {nodes.map(node => (
                        <NodeIcon key={node.id} node={node} />
                     ))}
                  </div>
               ) : (
                  <span className="text-[12px] text-white/30 font-mono">Empty workflow</span>
               )}
            </div>
         </div>

         {/* Details */}
         <div className="px-4 pt-4 pb-4 flex flex-col gap-3 border-t border-white/5">
            <div className="min-h-[40px]">
               <p className="text-[16px] font-semibold text-white leading-tight">{workflow.name}</p>
               <p className="text-[13px] text-white/50 mt-1 line-clamp-2 leading-relaxed">{workflow.description}</p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-white/5">
               <div className="flex items-center gap-2">
                  {workflow.published ? (
                     <>
                        <Globe size={13} strokeWidth={1.5} className="text-orange" />
                        <span className="text-[13px] font-medium text-orange">Published</span>
                     </>
                  ) : (
                     <>
                        <Boxes size={15} strokeWidth={1.5} className="text-white/60" />
                        <span className="text-[14px] font-medium text-white/60">
                           {workflow.canvas.nodes.length} nodes
                        </span>
                     </>
                  )}
               </div>
               <span className="text-[14px] font-mono text-white/40">
                  {(workflow.runs ?? 0).toLocaleString()} runs
               </span>
            </div>
         </div>
      </div>
   );
}
