import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { TrendingUp, ArrowLeftRight, Percent, Compass } from 'lucide-react';
import { chatService } from '@/services/chat.service';
import { ChatInput } from '@/components/chat/ChatInput';
import ProvanceLogo from '@/components/shared/ProvanceLogo';

const CAPABILITY_CARDS = [
	{
		icon: TrendingUp,
		title: 'Discover Tokens',
		desc: 'Find recent tokens and opportunities on Stellar',
		prompt: 'Show me recent tokens on Stellar',
	},
	{
		icon: ArrowLeftRight,
		title: 'Swap Assets',
		desc: 'Swap tokens on Stellar with the best available rates',
		prompt: 'I want to swap a token on Stellar',
	},
	{
		icon: Percent,
		title: 'Earn Yield',
		desc: 'Put your USDC to work and earn lending yield',
		prompt: 'How can I earn yield on Stellar?',
	},
	{
		icon: Compass,
		title: 'Explore Strategies',
		desc: 'Find the best ways to invest and grow on Stellar',
		prompt: 'Tell me possible ways to invest on Stellar',
	},
];

export default function NewChatPage() {
	const navigate = useNavigate();
	const queryClient = useQueryClient();

	const createChat = useMutation({
		mutationFn: (text: string) => chatService.create(text),
	});

	const send = async (text: string) => {
		createChat.mutate(text, {
			onSuccess: async (chat) => {
				await queryClient.invalidateQueries({ queryKey: ['chats'] });
				queryClient.setQueryData(['pending-chat-text', chat.id], text);
				navigate(`/app/chat/${chat.id}`);
			},
		});
	};

	return (
		<div className="flex flex-col h-full">
			<div className="flex flex-col flex-1 items-center justify-center gap-6 px-4 relative bottom-6">

				{/* Logo */}
				<ProvanceLogo className="text-white" style={{ height: '36px', width: '72px' }} />

				{/* Headline */}
				<h1 className="text-white text-3xl md:text-4xl font-semibold tracking-tight text-center font-manrope">
					Describe what you want done
				</h1>

				{/* Desktop: 2x2 grid */}
				<div className="hidden md:grid grid-cols-2 gap-3 w-full max-w-2xl">
					{CAPABILITY_CARDS.map(({ icon: Icon, title, desc, prompt }) => (
						<button
							key={title}
							type="button"
							onClick={() => send(prompt)}
							disabled={createChat.isPending}
							className="flex flex-col gap-2 text-left bg-[#161616] hover:bg-[#1e1e1e] border border-white/10 hover:border-white/20 rounded-lg p-4 transition-all cursor-pointer group disabled:opacity-50 disabled:cursor-not-allowed"
						>
							<div className="w-10 h-10 rounded-lg bg-white/10 group-hover:bg-white/15 flex items-center justify-center transition-colors mb-2">
								<Icon size={24} className="text-white/70" />
							</div>
							<div>
								<p className="text-white text-base font-semibold leading-tight">{title}</p>
								<p className="text-white/40 text-sm mt-0.5 leading-snug">{desc}</p>
							</div>
						</button>
					))}
				</div>

				{/* Mobile: horizontal scroll */}
				<div className="md:hidden w-full overflow-x-auto flex gap-3 pb-1 snap-x snap-mandatory px-4" style={{ scrollbarWidth: 'none' }}>
					{CAPABILITY_CARDS.map(({ icon: Icon, title, desc, prompt }) => (
						<button
							key={title}
							type="button"
							onClick={() => send(prompt)}
							disabled={createChat.isPending}
							className="flex flex-col gap-2 text-left bg-[#161616] border border-white/10 rounded-lg p-4 transition-all cursor-pointer shrink-0 w-[65vw] snap-start disabled:opacity-50"
						>
							<div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center mb-2">
								<Icon size={24} className="text-white/70" />
							</div>
							<div>
								<p className="text-white text-base font-semibold leading-tight">{title}</p>
								<p className="text-white/40 text-sm mt-0.5 leading-snug">{desc}</p>
							</div>
						</button>
					))}
				</div>
			</div>

			{/* Input */}
			<div className="shrink-0 px-4 pb-6 pt-2 max-w-2xl mx-auto w-full">
				<ChatInput onSend={send} disabled={createChat.isPending} />
			</div>
		</div>
	);
}
