import { Loader2 } from 'lucide-react';

interface SearchAgentItem {
	id: string;
	name: string;
	image_url: string | null;
	actionKey: string;
	content: string;
}

function SearchAgentRow({ agent }: { agent: SearchAgentItem }) {
	return (
		<div className="flex items-center gap-3 px-4 py-3 bg-[#141414] border border-[#222] hover:border-[#2e2e2e] transition-colors">
			<div className="w-9 h-9 rounded-full bg-[#1a1a1a] border border-[#333] flex items-center justify-center overflow-hidden shrink-0">
				{agent.image_url ? (
					<img src={agent.image_url} alt={agent.name} className="w-full h-full object-contain p-1.5" />
				) : (
					<span className="text-white/20 text-sm">◈</span>
				)}
			</div>
			<div className="flex-1 min-w-0">
				<p className="text-[13px] font-semibold text-white leading-tight truncate">{agent.name}</p>
				<p className="text-[11px] text-white/50 font-mono mt-0.5 truncate">{agent.actionKey}</p>
			</div>
		</div>
	);
}

export function SearchAgentCard({ part }: { part: { state: string; output?: SearchAgentItem[] } }) {
	if (part.state !== 'output-available') {
		return (
			<div className="flex items-center gap-2 bg-[#141414] border border-[#222] px-4 py-3 text-[13px] text-white/50">
				<Loader2 size={13} className="animate-spin" />
				Searching agents…
			</div>
		);
	}

	const agents = part.output ?? [];
	if (!agents.length) {
		return (
			<div className="bg-[#141414] border border-[#222] px-4 py-3 text-[13px] text-white/50">
				No agents found.
			</div>
		);
	}

	return (
		<div className="space-y-2 w-full">
			<p className="text-white/50 text-[11px] font-mono uppercase tracking-wide">Search results</p>
			<div className="flex flex-col gap-1">
				{agents.map(a => (
					<SearchAgentRow key={`${a.id}-${a.actionKey}`} agent={a} />
				))}
			</div>
		</div>
	);
}
