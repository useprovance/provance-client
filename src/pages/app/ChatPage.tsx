import { useCallback, useEffect, useState } from 'react';
import {
	MessageCircle,
	ChevronDown,
	Pencil,
	Trash2,
	X,
	List,
	Check,
} from 'lucide-react';
import { ChatInput } from '@/components/chat/ChatInput';
import { useChatAI, type ProvanceMessage } from '@/hooks/useChatAI';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router';
import { chatService, type Chat } from '@/services/chat.service';
import { MarkdownMessage } from '@/components/chat/MarkdownMessage';
import { AgentListCard } from '@/components/chat/AgentListCard';
import { AgentDetailCard } from '@/components/chat/AgentDetailCard';
import { WorkflowListCard } from '@/components/chat/WorkflowListCard';
import { GetWorkflowCard } from '@/components/chat/GetWorkflowCard';
import { WorkflowRunCard } from '@/components/chat/WorkflowRunCard';
import { ChatOutputPanel } from '@/components/chat/ChatOutputPanel';
import { ChatWorkflowPanel } from '@/components/chat/ChatWorkflowPanel';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { FormInput } from '@/components/ui/form-input';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export default function ChatPage() {
	const { id: chatId } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const queryClient = useQueryClient();

	const [renameOpen, setRenameOpen] = useState(false);
	const [renameValue, setRenameValue] = useState('');
	const [workflowsOpen, setWorkflowsOpen] = useState(false);
	const [selectedWorkflowId, setSelectedWorkflowId] = useState<string | null>(null);

	const chat = queryClient
		.getQueryData<Chat[]>(['chats'])
		?.find(c => c.id === chatId);
	const title = chat?.title ?? 'Chat';

	const pendingText = queryClient.getQueryData<string>(['pending-chat-text', chatId]);

	const { data: savedMessages } = useQuery({
		queryKey: ['chat-messages', chatId],
		queryFn: () => chatService.getMessages(chatId!),
		enabled: !!chatId,
	});

	const renameChat = useMutation({
		mutationFn: (newTitle: string) => chatService.rename(chatId!, newTitle),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ['chats'] }),
	});

	const deleteChat = useMutation({
		mutationFn: () => chatService.remove(chatId!),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['chats'] });
			navigate('/app/chat');
		},
	});

	const { messages, sendMessage, status, stop } = useChatAI({
		chatId: chatId!,
		initialMessages: savedMessages,
		onWorkflowRun: (workflowId) => {
			setSelectedWorkflowId(workflowId);
			setWorkflowsOpen(true);
		},
	});

	useEffect(() => {
		if (pendingText) {
			queryClient.removeQueries({ queryKey: ['pending-chat-text', chatId] });
			sendMessage({ text: pendingText });
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [pendingText]);

	const thinking = status === 'streaming' || status === 'submitted';

	const send = useCallback(
		(text: string) => sendMessage({ text }),
		[sendMessage]
	);

	return (
		<>
			<div className="flex h-full bg-[#0f0f0f]">
			<div className="flex flex-col flex-1 min-w-[480px]">
				{/* Header */}
				<div className="shrink-0 flex items-center justify-between px-4 h-12 border-b border-white/8 z-10">
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<button className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-white hover:bg-white/8 transition-colors cursor-pointer group/trigger">
								<MessageCircle size={20} strokeWidth={1.5} className="text-white shrink-0" />
								<span className="text-[14px] font-medium text-white max-w-[200px] truncate">{title}</span>
								<ChevronDown size={14} strokeWidth={2} className="text-white/70 shrink-0 group-hover/trigger:text-white transition-colors" />
							</button>
						</DropdownMenuTrigger>
						<DropdownMenuContent side="bottom" align="start" className="w-52 bg-[#1a1a1a] border border-white/10 p-1 shadow-2xl">
							<DropdownMenuItem
								onSelect={() => { setRenameValue(title); setRenameOpen(true); }}
								className="cursor-pointer px-3 py-2 text-[13px] text-white focus:text-white focus:bg-white/8 gap-3 [&_svg]:!size-[15px]"
							>
								<Pencil strokeWidth={1.5} />
								Rename
							</DropdownMenuItem>
							<DropdownMenuSeparator className="bg-white/10" />
							<DropdownMenuItem
								onSelect={() => deleteChat.mutate()}
								className="cursor-pointer px-3 py-2 text-[13px] text-red-400 focus:text-red-400 focus:bg-red-400/8 gap-3 [&_svg]:!size-[15px]"
							>
								<Trash2 strokeWidth={1.5} />
								Delete
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>

					<button
						onClick={() => setWorkflowsOpen(v => !v)}
						className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${workflowsOpen ? 'bg-white/8 text-white' : 'text-white/60 hover:bg-white/8 hover:text-white'}`}
					>
						<List size={20} strokeWidth={1.5} />
					</button>
				</div>

				{/* Body */}
				<div className="flex-1 flex flex-col overflow-hidden">
					<div className="flex-1 overflow-y-auto">
						{messages.length === 0 ? (
							<div className="flex items-center justify-center h-full">
								<p className="text-[13px] text-white/30">Start the conversation</p>
							</div>
						) : (
							<MessageList
								messages={messages}
								thinking={thinking}
								onOpenWorkflow={(id) => { setSelectedWorkflowId(id); setWorkflowsOpen(true); }}
							/>
						)}
					</div>

					{/* Input */}
					<div className="shrink-0 px-4 pb-6 pt-2 max-w-2xl mx-auto w-full">
						<ChatInput onSend={send} disabled={thinking} onStop={stop} />
					</div>
				</div>
			</div>

			{/* Side panels — full height */}
			{workflowsOpen && !selectedWorkflowId && (
				<ChatOutputPanel
					chatId={chatId!}
					onClose={() => setWorkflowsOpen(false)}
					onSelect={(id) => setSelectedWorkflowId(id)}
				/>
			)}
			{workflowsOpen && selectedWorkflowId && (
				<ChatWorkflowPanel
					key={selectedWorkflowId}
					workflowId={selectedWorkflowId}
					onClose={() => { setWorkflowsOpen(false); setSelectedWorkflowId(null); }}
					onWalletConfirmed={(address) => sendMessage({ text: `Wallet confirmed: ${address}. Run the workflow now.` })}
				/>
			)}
		</div>

			{/* Rename modal */}
			<Dialog open={renameOpen} onOpenChange={setRenameOpen}>
				<DialogContent
					aria-describedby={undefined}
					className="bg-[#141414] border border-white/10 p-0 gap-0 flex flex-col sm:max-w-[420px] [&>button]:hidden"
				>
					<DialogTitle className="sr-only">Rename chat</DialogTitle>
					<div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
						<p className="text-[15px] font-semibold text-white font-manrope">Rename chat</p>
						<button
							onClick={() => setRenameOpen(false)}
							className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
						>
							<X size={14} strokeWidth={2} className="text-white/70" />
						</button>
					</div>
					<div className="px-6 py-6">
						<FormInput label="Chat name" value={renameValue} onChange={setRenameValue} placeholder="Enter a new name" />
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
								if (trimmed && trimmed !== title) renameChat.mutate(trimmed);
								setRenameOpen(false);
							}}
							disabled={!renameValue.trim()}
							className="flex items-center gap-2 bg-sand hover:bg-sand-light text-ink-dark text-[12px] font-bold px-6 py-2 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
							style={{ clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)' }}
						>
							Save
						</button>
					</div>
				</DialogContent>
			</Dialog>
		</>
	);
}

type ProvancePart = ProvanceMessage['parts'][number];
type BackgroundStep = ProvancePart & { state: string };

const TOOL_LABELS: Record<string, string> = {
	'tool-search_agents': 'Searching agents',
	'tool-get_agent': 'Looking up agent',
	'tool-list_agents': 'Listing agents',
	'tool-create_workflow': 'Creating workflow',
	'tool-add_node': 'Adding step',
	'tool-connect_nodes': 'Connecting steps',
	'tool-disconnect_nodes': 'Disconnecting steps',
	'tool-configure_node': 'Configuring step',
	'tool-remove_node': 'Removing step',
	'tool-validate_workflow': 'Checking workflow',
	'tool-get_workflow': 'Loading workflow',
	'tool-list_workflows': 'Listing workflows',
	'tool-get_last_run': 'Getting run results',
	'tool-get_credential': 'Checking credentials',
	'tool-save_credential': 'Saving credential',
};

function toolLabel(type: string) {
	return TOOL_LABELS[type] ?? type.replace('tool-', '').replace(/_/g, ' ');
}

function isBackgroundStep(p: ProvancePart): p is BackgroundStep {
	if (!p.type.startsWith('tool-') || p.type === 'tool-run_workflow') return false;
	if ('input' in p) {
		const inp = p.input as Record<string, unknown> | undefined;
		if (p.type === 'tool-list_agents' && inp?.show) return false;
		if (p.type === 'tool-list_workflows' && inp?.show) return false;
		if (p.type === 'tool-show_workflow' && inp?.workflowId) return false;
		if (p.type === 'tool-get_agent' && inp?.show) return false;
	}
	return true;
}

function ToolStepsGroup({
	parts,
}: {
	parts: BackgroundStep[];
}) {
	const [expanded, setExpanded] = useState(false);
	const allDone = parts.every(p => p.state === 'output-available');

	if (!allDone) {
		const active = [...parts].reverse().find(p => p.state !== 'output-available') ?? parts[parts.length - 1];
		return (
			<span
				className="text-[13px] animate-shimmer bg-[linear-gradient(90deg,rgba(255,255,255,0.2)_0%,rgba(255,255,255,0.65)_50%,rgba(255,255,255,0.2)_100%)] bg-[length:200%_auto] bg-clip-text text-transparent"
			>
				{toolLabel(active.type)}
			</span>
		);
	}

	const summary = toolLabel(parts[parts.length - 1].type);

	return (
		<div className="flex flex-col gap-1.5">
			<button
				onClick={() => setExpanded(v => !v)}
				className="flex items-center gap-1.5 text-[13px] text-white/35 hover:text-white/50 transition-colors cursor-pointer w-fit"
			>
				<span>{summary}</span>
				<ChevronDown
					size={12}
					strokeWidth={2}
					className={`transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
				/>
			</button>
			{expanded && (
				<div className="border border-white/8 rounded-lg px-3 py-2.5 flex flex-col gap-2">
					{parts.map((p, i) => (
						<div key={i} className="flex items-center gap-2 text-[13px] text-white/30">
							<Check size={11} strokeWidth={2.5} className="text-white/25 shrink-0" />
							<span>{toolLabel(p.type)}</span>
						</div>
					))}
				</div>
			)}
		</div>
	);
}

function MessageList({
	messages,
	thinking,
	onOpenWorkflow,
}: {
	messages: ProvanceMessage[];
	thinking: boolean;
	onOpenWorkflow: (id: string) => void;
}) {
	return (
		<div className="flex flex-col gap-6 px-4 py-8 max-w-2xl mx-auto w-full">
			{messages.map(msg => {
				if (msg.role === 'user') {
					const text = msg.parts.filter(p => p.type === 'text').map(p => p.text).join('');
					if (!text) return null;
					return (
						<div key={msg.id} className="flex justify-end">
							<div className="max-w-[80%] px-4 py-2.5 text-[15px] leading-relaxed bg-[#232323] rounded-[18px] rounded-br-[4px] text-white break-all">
								{text}
							</div>
						</div>
					);
				}
				const hasContent = msg.parts.some(p =>
					p.type === 'text' || p.type === 'data-workflow' || p.type.startsWith('tool-')
				);
				if (!hasContent) return null;

				const isStreamingMsg = thinking && msg.id === messages[messages.length - 1]?.id;
				const bgSteps = msg.parts.filter(isBackgroundStep);
				const bgStepSet = new Set<ProvancePart>(bgSteps);

				return (
					<div key={msg.id} className="flex flex-col gap-3 w-full">
						<div className="max-w-[96%] flex flex-col gap-3">
							{bgSteps.length > 0 && (
								<ToolStepsGroup parts={bgSteps} />
							)}
							{msg.parts.map((p, i) => {
								if (bgStepSet.has(p)) return null;
								if (p.type === 'text' && p.text) return <MarkdownMessage key={i} content={p.text} streaming={isStreamingMsg} />;
								if (p.type === 'tool-list_agents' && p.input?.show) return <AgentListCard key={i} state={p.state} output={p.state === 'output-available' ? p.output : undefined} />;
								if (p.type === 'tool-list_workflows' && p.input?.show) return <WorkflowListCard key={i} state={p.state} output={p.state === 'output-available' ? p.output : undefined} onOpen={onOpenWorkflow} />;
								if (p.type === 'tool-show_workflow' && p.input?.workflowId) return <GetWorkflowCard key={i} workflowId={p.input.workflowId} onOpen={onOpenWorkflow} />;
								if (p.type === 'tool-get_agent' && p.input?.show) return <AgentDetailCard key={i} state={p.state} output={p.state === 'output-available' ? p.output : undefined} />;
								return null;
							})}
						</div>
						{msg.parts.map((p, i) => {
							if (p.type !== 'tool-run_workflow' || !p.input?.workflowId) return null;
							const runId = p.state === 'output-available' ? (p.output.runId || undefined) : undefined;
							if (!runId) return null;
							return <WorkflowRunCard key={i} workflowId={p.input.workflowId} runId={runId} />;
						})}
					</div>
				);
			})}
			{thinking && (() => {
				const last = messages[messages.length - 1];
				const hasActiveSteps = last?.role === 'assistant' && last.parts.some(p => isBackgroundStep(p) && p.state !== 'output-available');
				if (hasActiveSteps) return null;
				return (
					<div className="flex justify-start">
						<span className="text-[13px] animate-shimmer bg-[linear-gradient(90deg,rgba(255,255,255,0.2)_0%,rgba(255,255,255,0.65)_50%,rgba(255,255,255,0.2)_100%)] bg-[length:200%_auto] bg-clip-text text-transparent">
							Thinking...
						</span>
					</div>
				);
			})()}
		</div>
	);
}
