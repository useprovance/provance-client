import { useState } from 'react';
import { ChevronRight, CheckCircle2, Loader2, Zap } from 'lucide-react';

export const BUILDER_TOOL_TYPES = new Set([
	'tool-create_workflow',
	'tool-add_node',
	'tool-connect_nodes',
	'tool-disconnect_nodes',
	'tool-configure_node',
	'tool-remove_node',
	'tool-run_workflow',
]);

function stepLabel(part: { type: string; state: string; output?: unknown; input?: unknown }): string {
	const done = part.state === 'output-available';
	switch (part.type) {
		case 'tool-create_workflow': {
			const name = (part.output as { name?: string } | null)?.name;
			return done && name ? `Created "${name}"` : 'Creating workflow…';
		}
		case 'tool-add_node':
			return done ? 'Added agent node' : 'Adding agent node…';
		case 'tool-connect_nodes':
			return done ? 'Connected nodes' : 'Connecting nodes…';
		case 'tool-disconnect_nodes':
			return done ? 'Disconnected nodes' : 'Disconnecting nodes…';
		case 'tool-configure_node':
			return done ? 'Configured node' : 'Configuring node…';
		case 'tool-remove_node':
			return done ? 'Removed node' : 'Removing node…';
		case 'tool-run_workflow':
			return done ? 'Workflow ran' : 'Running workflow…';
		default:
			return part.type.replace('tool-', '');
	}
}

export function WorkflowProgressCard({
	parts,
	thinking,
}: {
	parts: { type: string; state: string; output?: unknown; input?: unknown }[];
	thinking: boolean;
}) {
	const allDone = !thinking && parts.every(p => p.state === 'output-available');
	const [expanded, setExpanded] = useState(false);

	if (allDone && !expanded) {
		return (
			<button
				onClick={() => setExpanded(true)}
				className="flex items-center gap-2 text-[12px] text-white/40 hover:text-white/60 transition-colors cursor-pointer group"
			>
				<Zap size={12} className="text-sand/50 shrink-0" />
				<span>Built workflow · {parts.length} steps</span>
				<ChevronRight size={12} className="shrink-0 group-hover:translate-x-0.5 transition-transform" />
			</button>
		);
	}

	return (
		<div className="flex flex-col gap-2 bg-[#141414] border border-[#222] rounded-md px-4 py-3 w-full">
			<div className="flex items-center justify-between">
				<div className="flex items-center gap-2">
					{allDone ? (
						<Zap size={12} className="text-sand/60 shrink-0" />
					) : (
						<Loader2 size={12} className="animate-spin text-sand/60 shrink-0" />
					)}
					<span className="text-[12px] font-medium text-white/70">
						{allDone ? `Built workflow · ${parts.length} steps` : 'Building workflow…'}
					</span>
				</div>
				{allDone && (
					<button
						onClick={() => setExpanded(false)}
						className="text-white/30 hover:text-white/60 transition-colors cursor-pointer"
					>
						<ChevronRight size={12} className="rotate-90" />
					</button>
				)}
			</div>

			<div className="flex flex-col gap-1.5 pl-0.5">
				{parts.map((p, i) => {
					const done = p.state === 'output-available';
					const isActive = !done && parts.slice(0, i).every(prev => prev.state === 'output-available');
					return (
						<div key={i} className="flex items-center gap-2">
							{done ? (
								<CheckCircle2 size={11} className="text-emerald-400/70 shrink-0" />
							) : isActive ? (
								<Loader2 size={11} className="animate-spin text-sand/50 shrink-0" />
							) : (
								<div className="w-[11px] h-[11px] rounded-full border border-white/15 shrink-0" />
							)}
							<span className={`text-[12px] leading-tight transition-colors ${
								done ? 'text-white/60' : isActive ? 'text-white/80' : 'text-white/25'
							}`}>
								{stepLabel(p)}
							</span>
						</div>
					);
				})}
			</div>
		</div>
	);
}
