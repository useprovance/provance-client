import { useRef, useState } from "react";
import { Handle, Position, useReactFlow, useEdges, type NodeProps, type Node } from "@xyflow/react";
import { Plus, Zap } from "lucide-react";

import type { WorkflowNode } from "@/services/workflow.service";
import { useEditorStore } from "@/stores/editor.store";
import { NodeToolbar } from "./NodeToolbar";
import { TRIGGERS } from "@/data/triggers.data";

const BOX_SIZE = 96;

export function TriggerNode({ id, data, selected }: NodeProps<Node<WorkflowNode>>) {
   const openModal = useEditorStore((s) => s.openModal);
   const openConfig = useEditorStore((s) => s.openConfig);
   const { deleteElements } = useReactFlow();
   const edges = useEdges();
   const hasOutgoing = edges.some((e) => e.source === id);
   const [toolbarVisible, setToolbarVisible] = useState(false);
   const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

   const trigger = TRIGGERS.find(t => t.id === data.nodeId) ?? TRIGGERS[0];
   const Icon = trigger.icon;

   const showToolbar = () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setToolbarVisible(true);
   };

   const hideToolbar = () => {
      hideTimer.current = setTimeout(() => setToolbarVisible(false), 120);
   };

   return (
      <div
         className="relative"
         style={{ width: BOX_SIZE }}
         onMouseEnter={showToolbar}
         onMouseLeave={hideToolbar}
      >
         <div
            onClick={() => openConfig(id)}
            style={{ width: BOX_SIZE, height: BOX_SIZE, borderWidth: "1.5px" }}
            className={`
               relative flex items-center justify-center rounded-t-[60px] rounded-b-md cursor-pointer
               bg-[hsl(0,0%,17%)] [background-clip:padding-box] transition-shadow
               border border-[oklch(100%_0_89.88_/_0.2)]
               ${selected ? "shadow-[0_0_0_6px_oklch(100%_0_89.88_/_0.4)]" : ""}
            `}
         >
            {/* Zap badge — top center */}
            <div className="absolute -top-5 left-1/2 -translate-x-1/2">
               <Zap size={16} strokeWidth={2} className="text-white/50" fill="currentColor" />
            </div>
            <NodeToolbar
               visible={toolbarVisible || (selected ?? false)}
               onDelete={() => deleteElements({ nodes: [{ id }] })}
               onMouseEnter={showToolbar}
               onMouseLeave={hideToolbar}
            />

            <Handle
               type="source"
               position={Position.Bottom}
               className="!w-4 !h-4 !bg-[hsl(0,0%,17%)] !border !border-[oklch(0.5_0_0)] !rounded-full !transition-[transform,background,border-width] !duration-200 hover:!scale-150 hover:!border-[1.5px] hover:!border-[oklch(88.53%_0_89.88)] hover:!bg-[hsl(0,0%,38%)] !z-20"
            />

            <Icon size={48} strokeWidth={1} className="text-white/80" />
         </div>

         <div
            className="absolute flex flex-col items-center"
            style={{ top: BOX_SIZE, left: "50%", transform: "translateX(-50%)" }}
         >
            <div className="w-[2px] h-[10px] bg-[oklch(42%_0_0)]" />
            <div
               className="px-5 py-1.5 rounded-sm border border-white/10 bg-[hsl(0,0%,13%)] text-center pointer-events-none overflow-hidden"
               style={{ minWidth: 140, maxWidth: 220 }}
            >
               <p
                  className="text-[0.8125rem] font-medium text-white leading-[1.25] overflow-hidden"
                  style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, overflowWrap: "anywhere" }}
               >
                  {data.label ?? trigger.label}
               </p>
               <p className="text-[0.75rem] text-white/45 leading-[1.25] whitespace-nowrap overflow-hidden text-ellipsis mt-0.5">
                  Trigger
               </p>
            </div>
            {!hasOutgoing && (
               <>
                  <div className="w-[2px] h-[36px] bg-[oklch(42%_0_0)]" />
                  <button
                     onClick={() => openModal(id)}
                     className="nodrag w-6 h-6 rounded-[4px] bg-[hsl(0,0%,17%)] text-[oklch(90.67%_0_89.88)] hover:bg-[oklch(31.71%_0_89.88)] hover:text-[oklch(95.51%_0_89.88)] transition-colors cursor-pointer inline-flex items-center justify-center shrink-0"
                  >
                     <Plus size={12} strokeWidth={3} />
                  </button>
               </>
            )}
         </div>
      </div>
   );
}
