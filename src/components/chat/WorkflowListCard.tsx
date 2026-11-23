import { Loader2, ArrowUpRight, Boxes } from 'lucide-react';

interface WorkflowNode {
	image_url: string;
	label: string;
}

interface WorkflowItem {
	id: string;
	name: string;
	updated_at: string;
	nodes: WorkflowNode[];
}

function WorkflowRow({ workflow, onOpen }: { workflow: WorkflowItem; onOpen: (id: string) => void }) {
	const hasNodes = workflow.nodes?.length > 0;

	return (
		<div
			onClick={() => onOpen(workflow.id)}
			className="flex flex-col bg-[#141414] hover:bg-[#181818] border border-[#222] hover:border-[#2e2e2e] transition-colors overflow-hidden rounded-md cursor-pointer"
		>
			{/* Canvas preview — same as WorkflowCard */}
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
					{hasNodes ? (
						<div className="flex items-center gap-3">
							{workflow.nodes.map((node, i) => (
								<div key={i} className="w-10 h-10 rounded bg-[#222] border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
									<img src={node.image_url} alt={node.label} className="w-7 h-7 object-contain" />
								</div>
							))}
						</div>
					) : (
						<span
							className="flex items-center gap-1.5 bg-sand text-ink-dark text-[11px] font-bold px-4 py-1.5 border-2 border-ink/20"
							style={{ clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)' }}
						>
							Open
							<ArrowUpRight size={12} strokeWidth={2} />
						</span>
					)}
				</div>
			</div>

			{/* Details — same as WorkflowCard */}
			<div className="px-4 pt-3 pb-3 flex flex-col gap-2 border-t border-white/5">
				<p className="text-[15px] font-semibold text-white leading-tight">{workflow.name}</p>
				<div className="flex items-center justify-between">
					<div className="flex items-center gap-1.5">
						<Boxes size={13} strokeWidth={1.5} className="text-white/60" />
						<span className="text-[12px] text-white/60">{workflow.nodes?.length ?? 0} nodes</span>
					</div>
					<span className="text-[11px] text-white/60">
						{new Date(workflow.updated_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
					</span>
				</div>
			</div>
		</div>
	);
}

export function WorkflowListCard({
	state,
	output,
	onOpen,
}: {
	state: string;
	output?: WorkflowItem[];
	onOpen: (id: string) => void;
}) {
	if (state !== 'output-available') {
		return (
			<div className="flex items-center gap-2 bg-[#141414] border border-[#222] rounded-md px-4 py-3 text-[13px] text-white/50">
				<Loader2 size={13} className="animate-spin" />
				Loading workflows…
			</div>
		);
	}

	const workflows = output ?? [];
	if (!workflows.length) {
		return (
			<div className="bg-[#141414] border border-[#222] rounded-md px-4 py-3 text-[13px] text-white/50">
				No workflows found.
			</div>
		);
	}

	return (
		<div className="space-y-2 w-full">
			<p className="text-white/50 text-[11px] font-mono uppercase tracking-wide">Workflows</p>
			<div className="grid grid-cols-2 gap-2">
				{workflows.map(w => (
					<WorkflowRow key={w.id} workflow={w} onOpen={onOpen} />
				))}
			</div>
		</div>
	);
}
