import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { LayoutDashboard, Search, Plus, X } from "lucide-react";
import { WorkflowCard } from "@/components/workflow/WorkflowCard";
import CreateWorkflowModal from "@/components/workflow/CreateWorkflowModal";
import { workflowService } from "@/services/workflow.service";
import { queryClient } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { FormInput } from "@/components/ui/form-input";

export default function AppHomePage() {
   const [search, setSearch] = useState("");
   const [createOpen, setCreateOpen] = useState(false);
   const [renameOpen, setRenameOpen] = useState(false);
   const [renameTarget, setRenameTarget] = useState<{ id: string; name: string } | null>(null);
   const [renameValue, setRenameValue] = useState("");

   // Data is prefetched by the route loader — no loading state needed here
   const { data } = useQuery({
      queryKey: ["workflows"],
      queryFn: () => workflowService.getAll(),
   });

   const remove = useMutation({
      mutationFn: (id: string) => workflowService.remove(id),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workflows"] }),
   });

   const rename = useMutation({
      mutationFn: ({ id, name }: { id: string; name: string }) =>
         workflowService.update(id, { name }),
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workflows"] }),
   });

   function handleRename(id: string, currentName: string) {
      setRenameTarget({ id, name: currentName });
      setRenameValue(currentName);
      setRenameOpen(true);
   }

   const workflows = (data ?? []).filter((w) =>
      w.name.toLowerCase().includes(search.toLowerCase())
   );

   return (
      <div className="p-8 h-full overflow-y-auto">
         <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-full bg-white/8 shrink-0">
               <LayoutDashboard className="size-4 text-white/60" />
            </div>
            <h1 className="text-2xl font-semibold text-white font-manrope">Workflows</h1>
         </div>

         <div className="mt-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 w-full max-w-sm rounded-full border border-white/10 bg-white/5 px-4 py-2">
               <Search className="size-4 text-white/30 shrink-0" />
               <input
                  type="text"
                  placeholder="Search workflows..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-white/30 outline-none"
               />
            </div>

            <button
               onClick={() => setCreateOpen(true)}
               className="flex items-center gap-2 bg-sand hover:bg-sand-light text-ink-dark text-[12px] font-bold px-5 py-2 shrink-0 transition-colors cursor-pointer"
               style={{ clipPath: "polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)" }}
            >
               <Plus size={13} strokeWidth={2.5} />
               New Workflow
            </button>
         </div>

         <div className="mt-6">
            {data === undefined ? null : workflows.length === 0 ? (
               <div className="flex flex-col items-center justify-center gap-4 py-24 border border-dashed border-sand/10">
                  <p className="text-[13px] text-sand/30">No workflows yet</p>
                  <button
                     onClick={() => setCreateOpen(true)}
                     className="flex items-center gap-2 bg-sand hover:bg-sand-light text-ink-dark text-[12px] font-bold px-5 py-2 transition-colors cursor-pointer"
                     style={{ clipPath: "polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)" }}
                  >
                     <Plus size={13} strokeWidth={2.5} />
                     Create your first workflow
                  </button>
               </div>
            ) : (
               <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {workflows.map((w) => (
                     <WorkflowCard
                        key={w.id}
                        workflow={w}
                        onDelete={(id) => remove.mutate(id)}
                        onRename={handleRename}
                     />
                  ))}
               </div>
            ) }
         </div>

         <CreateWorkflowModal open={createOpen} onOpenChange={setCreateOpen} />

         <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
            <DialogContent
               aria-describedby={undefined}
               className="bg-[#141414] border border-white/10 p-0 gap-0 flex flex-col sm:max-w-[420px] [&>button]:hidden"
            >
               <DialogTitle className="sr-only">Rename workflow</DialogTitle>
               <div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
                  <p className="text-[15px] font-semibold text-white font-manrope">Rename workflow</p>
                  <button
                     onClick={() => setRenameOpen(false)}
                     className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
                  >
                     <X size={14} strokeWidth={2} className="text-white/70" />
                  </button>
               </div>
               <div className="px-6 py-6">
                  <FormInput label="Workflow name" value={renameValue} onChange={setRenameValue} placeholder="Enter a new name" />
               </div>
               <div className="px-6 py-4 border-t border-white/8 flex items-center justify-between">
                  <button
                     onClick={() => setRenameOpen(false)}
                     className="text-[13px] text-white/40 hover:text-white transition-colors cursor-pointer"
                  >
                     Cancel
                  </button>
                  <button
                     onClick={() => {
                        const trimmed = renameValue.trim();
                        if (trimmed && renameTarget && trimmed !== renameTarget.name) {
                           rename.mutate({ id: renameTarget.id, name: trimmed });
                        }
                        setRenameOpen(false);
                     }}
                     disabled={!renameValue.trim()}
                     className="flex items-center gap-2 bg-sand hover:bg-sand-light text-ink-dark text-[12px] font-bold px-6 py-2 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                     style={{ clipPath: "polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)" }}
                  >
                     Save
                  </button>
               </div>
            </DialogContent>
         </Dialog>
      </div>
   );
}
