import { Loader2 } from 'lucide-react';

interface AgentItem {
	id: string;
	name: string;
	image_url: string | null;
	description: string | null;
}

function AgentMiniCard({ agent }: { agent: AgentItem }) {
	return (
		<div className="relative flex flex-col bg-[#141414] border border-[#222] rounded-md overflow-hidden">
			{/* Dots header */}
			<div className="relative h-10 shrink-0">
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

			{/* Avatar overlapping header */}
			<div className="absolute top-[22px] left-3 w-9 h-9 rounded-full bg-[#1a1a1a] border border-[#333] flex items-center justify-center overflow-hidden z-10">
				{agent.image_url ? (
					<img src={agent.image_url} alt={agent.name} className="w-full h-full object-contain p-1.5" />
				) : (
					<span className="text-white/20 text-sm">◈</span>
				)}
			</div>

			{/* Content */}
			<div className="px-3 pt-6 pb-3">
				<p className="text-[13px] font-semibold text-white leading-tight truncate">{agent.name}</p>
				{agent.description && (
					<p className="text-[11px] text-white/60 mt-0.5 line-clamp-2 leading-snug">{agent.description}</p>
				)}
			</div>
		</div>
	);
}

export function AgentListCard({ state, output }: { state: string; output?: AgentItem[] }) {
	if (state !== 'output-available') {
		return (
			<div className="flex items-center gap-2 bg-[#141414] border border-[#222] rounded-md px-4 py-3 text-[13px] text-white/50">
				<Loader2 size={13} className="animate-spin" />
				Loading agents…
			</div>
		);
	}

	const agents = output ?? [];
	if (!agents.length) {
		return (
			<div className="bg-[#141414] border border-[#222] rounded-md px-4 py-3 text-[13px] text-white/50">
				No agents found.
			</div>
		);
	}

	return (
		<div className="space-y-2 w-full">
			<p className="text-white/50 text-[11px] font-mono uppercase tracking-wide">Agents</p>
			<div className="grid grid-cols-2 gap-2">
				{agents.map((a) => (
					<AgentMiniCard key={a.id} agent={a} />
				))}
			</div>
		</div>
	);
}
