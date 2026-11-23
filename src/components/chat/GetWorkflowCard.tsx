import { Loader2, AlertCircle, Boxes, Globe } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { workflowService } from '@/services/workflow.service';

export function GetWorkflowCard({ workflowId, onOpen }: { workflowId: string; onOpen: (id: string) => void }) {
	const { data: workflow, isError, isPending } = useQuery({
		queryKey: ['workflow', workflowId],
		queryFn: () => workflowService.getById(workflowId),
		staleTime: 30_000,
		retry: 0,
	});

	if (isPending) {
		return (
			<div className="flex items-center gap-2 bg-[#141414] border border-[#222] rounded-md px-4 py-3 text-[13px] text-white/50">
				<Loader2 size={13} className="animate-spin" />
				Loading workflow…
			</div>
		);
	}

	if (isError || !workflow) {
		return (
			<div className="flex items-center gap-3 px-4 py-3 bg-white/3 border border-white/8 rounded-xl w-full max-w-xs opacity-60">
				<AlertCircle size={15} className="text-white/40 shrink-0" />
				<p className="text-[13px] text-white/40">Workflow not found</p>
			</div>
		);
	}

	const nodes = (workflow.canvas?.nodes ?? []).filter(n => n.image_url).slice(0, 6);

	return (
		<div
			onClick={() => onOpen(workflow.id)}
			className="flex flex-col bg-[#141414] hover:bg-[#181818] border border-[#222] hover:border-[#2e2e2e] transition-colors overflow-hidden rounded-md cursor-pointer w-full"
		>
			<div className="relative h-28 overflow-hidden">
				<div
					className="absolute inset-0"
					style={{
						backgroundImage: 'radial-gradient(circle, rgba(227,216,197,0.12) 1px, transparent 1px)',
						backgroundSize: '6px 6px',
						backgroundColor: '#141414',
					}}
				/>
				<div className="absolute inset-0 flex items-center justify-center">
					{nodes.length > 0 ? (
						<div className="flex items-center gap-3">
							{nodes.map((node, i) => (
								<div key={i} className="w-10 h-10 rounded bg-[#222] border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
									<img src={node.image_url as string} alt={node.label as string} className="w-7 h-7 object-contain" />
								</div>
							))}
						</div>
					) : (
						<span className="text-[11px] text-white/30 font-mono">Empty workflow</span>
					)}
				</div>
			</div>

			<div className="px-4 pt-3 pb-3 flex flex-col gap-2 border-t border-white/5">
				<p className="text-[15px] font-semibold text-white leading-tight">{workflow.name}</p>
				<div className="flex items-center justify-between">
					<div className="flex items-center gap-1.5">
						{workflow.published ? (
							<><Globe size={13} strokeWidth={1.5} className="text-orange" /><span className="text-[12px] text-orange">Published</span></>
						) : (
							<><Boxes size={13} strokeWidth={1.5} className="text-white/60" /><span className="text-[12px] text-white/60">{workflow.canvas?.nodes?.length ?? 0} nodes</span></>
						)}
					</div>
					<span className="text-[11px] text-white/40 font-mono">{(workflow.runs ?? 0).toLocaleString()} runs</span>
				</div>
			</div>
		</div>
	);
}
