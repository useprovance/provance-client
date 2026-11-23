import type { ProvanceAction } from '@/services/agent.service';

export function ActionCard({ action }: { action: ProvanceAction }) {
	return (
		<div className="flex items-start gap-3 px-3 py-3 bg-white/4 border border-white/6">
			<span className={`mt-0.5 text-[9px] font-mono font-bold tracking-wider px-1.5 py-0.5 shrink-0 ${action.method === 'GET' ? 'bg-sky-500/10 text-sky-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
				{action.method}
			</span>
			<div className="flex-1 min-w-0">
				<p className="text-[13px] text-white font-medium leading-tight">{action.name}</p>
				{action.description && (
					<p className="text-[11px] text-white/55 mt-0.5 line-clamp-2 leading-relaxed">{action.description}</p>
				)}
				{action.x402 && (
					<div className="flex items-center gap-2 mt-1.5">
						<span className="text-[9px] font-mono uppercase tracking-widest text-orange/80 bg-orange/10 px-1.5 py-0.5">x402</span>
					</div>
				)}
			</div>
		</div>
	);
}
