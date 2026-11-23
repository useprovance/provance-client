import { Loader2 } from 'lucide-react';
import type { ProvanceAction } from '@/services/agent.service';
import { ActionCard } from '@/components/agents/ActionCard';

interface AgentDetail {
	id: string;
	name: string;
	description: string;
	image_url: string;
	actions: (ProvanceAction & { key: string })[];
}

export function AgentDetailCard({ state, output }: { state: string; output?: AgentDetail | { error: string } }) {
	if (state !== 'output-available') {
		return (
			<div className="flex items-center gap-2 bg-[#141414] border border-[#222] rounded-md px-4 py-3 text-[13px] text-white/50">
				<Loader2 size={13} className="animate-spin" />
				Loading agent…
			</div>
		);
	}

	if (!output || 'error' in output) {
		return (
			<div className="bg-[#141414] border border-[#222] rounded-md px-4 py-3 text-[13px] text-white/50">
				Agent not found.
			</div>
		);
	}

	const agent = output as AgentDetail;

	return (
		<div className="flex flex-col gap-3 w-full max-w-sm">
			<div className="relative flex flex-col bg-[#141414] border border-[#222] rounded-md overflow-hidden">
				{/* Dots header — same as AgentCard */}
				<div className="relative h-16 shrink-0">
					<div className="absolute inset-0" style={{ backgroundColor: 'rgba(204,189,159,0.06)' }} />
					<div
						className="absolute inset-0"
						style={{
							WebkitMaskImage: "url('/icons/dots.svg')",
							WebkitMaskSize: '7px 7px',
							maskImage: "url('/icons/dots.svg')",
							maskSize: '7px 7px',
							backgroundColor: 'rgba(204,189,159,0.12)',
						}}
					/>
				</div>

				{/* Avatar overlapping header — same as AgentCard */}
				<div className="absolute top-[40px] left-5 w-12 h-12 bg-[#1a1a1a] border border-[#333] flex items-center justify-center z-10 rounded-full overflow-hidden">
					{agent.image_url ? (
						<img src={agent.image_url} alt={agent.name} className="w-full h-full object-contain p-1.5" />
					) : (
						<span className="text-white/20 text-lg">◈</span>
					)}
				</div>

				<div className="p-5 pt-10">
					<p className="text-[18px] font-semibold text-white leading-tight font-geist">{agent.name}</p>
					{agent.description && (
						<p className="text-[13px] text-white/60 mt-1.5 leading-relaxed">{agent.description}</p>
					)}
				</div>
			</div>

			{agent.actions?.length > 0 && (
				<div className="flex flex-col gap-2">
					<p className="text-[11px] font-mono uppercase tracking-widest text-white/50">Actions</p>
					{agent.actions.map(a => (
						<ActionCard key={a.key} action={a} />
					))}
				</div>
			)}
		</div>
	);
}
