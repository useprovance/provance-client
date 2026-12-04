import { useRef } from 'react';
import { useChat } from '@ai-sdk/react';
import {
	DefaultChatTransport,
	lastAssistantMessageIsCompleteWithToolCalls,
	type UIMessage,
} from 'ai';
import { useQueryClient } from '@tanstack/react-query';
import { useEditorStore } from '@/stores/editor.store';
import { workflowService } from '@/services/workflow.service';
import { chatService } from '@/services/chat.service';
import { agentService, type Agent, type ProvanceAction } from '@/services/agent.service';
import { TRIGGERS } from '@/data/triggers.data';
import { env } from '@/utils/env.utils';

const BASE = env.VITE_API_URL;

type ProvanceTools = {
	get_agent: {
		input: { agentId: string; show: boolean };
		output: { id: string; name: string; description: string; image_url: string; actions: (ProvanceAction & { key: string })[] } | { error: string };
	};
	list_agents: {
		input: { show: boolean };
		output: Pick<Agent, 'id' | 'name' | 'description' | 'image_url'>[];
	};
	search_agents: {
		input: { query: string };
		output: { id: string; name: string; image_url: string | null; actionKey: string; content: string }[];
	};
	get_workflow: {
		input: { workflowId: string };
		output: { id: string; name: string; nodes: number } | { error: string };
	};
	show_workflow: {
		input: { workflowId: string };
		output: { id: string } | { error: string };
	};
	list_workflows: {
		input: { show: boolean };
		output: { id: string; name: string; updated_at: string; nodes: { image_url: string; label: string }[] }[];
	};
	create_workflow: {
		input: { name: string };
		output: { id: string; name: string };
	};
	add_node: {
		input: { workflowId: string; agentId: string; actionKey: string };
		output: string;
	};
	connect_nodes: {
		input: { workflowId: string; sourceId: string; targetId: string };
		output: string;
	};
	disconnect_nodes: {
		input: { workflowId: string; sourceId: string; targetId: string };
		output: string;
	};
	configure_node: {
		input: {
			workflowId: string;
			nodeId: string;
			config: {
				parameters?: Record<string, string>;
				__links?: Record<string, string>;
			};
		};
		output: string;
	};
	remove_node: {
		input: { workflowId: string; nodeId: string };
		output: string;
	};
	run_workflow: {
		input: { workflowId: string; reason: string; stellarAddress?: string };
		output: { runId: string; status: 'success' | 'error'; steps: { label: string; status: string; output?: unknown; error?: string }[] };
	};
};

export type ProvanceMessage = UIMessage<
	unknown,
	Record<string, never>,
	ProvanceTools
>;

export function useChatAI({
	chatId,
	initialMessages,
	onWorkflowRun,
}: {
	chatId: string;
	initialMessages?: UIMessage[];
	onWorkflowRun?: (workflowId: string) => void;
}) {
	const queryClient = useQueryClient();
	const messagesRef = useRef<ProvanceMessage[]>([]);

	const initCanvas = useEditorStore(s => s.initCanvas);
	const addAgentNode = useEditorStore(s => s.addAgentNode);
	const onConnect = useEditorStore(s => s.onConnect);
	const onEdgesChange = useEditorStore(s => s.onEdgesChange);
	const updateNodeConfig = useEditorStore(s => s.updateNodeConfig);
	const removeNode = useEditorStore(s => s.removeNode);
	const triggerRun = useEditorStore(s => s.triggerRun);
	const confirmRun = useEditorStore(s => s.confirmRun);

	const ensureCanvas = async (workflowId: string) => {
		if (useEditorStore.getState().workflowId !== workflowId) {
			const workflow = await workflowService.getById(workflowId);
			initCanvas(workflow);
		}
	};

	const { messages, sendMessage, addToolOutput, status, setMessages, stop } =
		useChat<ProvanceMessage>({
			id: chatId,
			messages: (initialMessages ?? []) as ProvanceMessage[],
			transport: new DefaultChatTransport({
				api: `${BASE}/ai/chat`,
				credentials: 'include',
				body: () => {
					const { nodes, edges } = useEditorStore.getState();
					return {
						chatId,
						canvas: nodes.length ? {
							nodes: nodes.map(n => ({ ...n.data, position: n.position })),
							edges: edges.map(e => ({ source: e.source, target: e.target })),
						} : undefined,
					};
				},
			}),
			sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
			async onToolCall({ toolCall }) {
				if (toolCall.dynamic) return;
				try {
					if (toolCall.toolName === 'add_node') {
						await ensureCanvas(toolCall.input.workflowId);
						if (toolCall.input.agentId.startsWith('trigger/')) {
							const trigger = TRIGGERS.find(t => t.id === toolCall.input.agentId) ?? TRIGGERS[0];
							const nodeId = addAgentNode(
								{ agentId: trigger.id, label: trigger.label, image_url: null },
								{ key: trigger.id, label: trigger.label }
							);
							addToolOutput({ tool: 'add_node', toolCallId: toolCall.toolCallId, output: nodeId });
						} else {
							const agent = await agentService.getById(toolCall.input.agentId);
							const action = agent.services[toolCall.input.actionKey] as ProvanceAction;
							const nodeId = addAgentNode(
								{ agentId: agent.id, label: agent.name, image_url: agent.image_url },
								{ key: toolCall.input.actionKey, label: action.name, endpoint: action.endpoint, x402: !!action.x402, payment: action.payment }
							);
							addToolOutput({ tool: 'add_node', toolCallId: toolCall.toolCallId, output: nodeId });
						}
					} else if (toolCall.toolName === 'connect_nodes') {
						await ensureCanvas(toolCall.input.workflowId);
						onConnect({
							source: toolCall.input.sourceId,
							target: toolCall.input.targetId,
							sourceHandle: null,
							targetHandle: null,
						});
						addToolOutput({
							tool: 'connect_nodes',
							toolCallId: toolCall.toolCallId,
							output: 'done',
						});
					} else if (toolCall.toolName === 'disconnect_nodes') {
						await ensureCanvas(toolCall.input.workflowId);
						const edge = useEditorStore
							.getState()
							.edges.find(
								e =>
									e.source === toolCall.input.sourceId &&
									e.target === toolCall.input.targetId
							);
						if (edge) onEdgesChange([{ type: 'remove', id: edge.id }]);
						addToolOutput({
							tool: 'disconnect_nodes',
							toolCallId: toolCall.toolCallId,
							output: edge ? 'done' : 'edge not found',
						});
					} else if (toolCall.toolName === 'configure_node') {
						await ensureCanvas(toolCall.input.workflowId);
						updateNodeConfig(
							toolCall.input.nodeId,
							toolCall.input.config
						);
						addToolOutput({
							tool: 'configure_node',
							toolCallId: toolCall.toolCallId,
							output: 'done',
						});
					} else if (toolCall.toolName === 'remove_node') {
						await ensureCanvas(toolCall.input.workflowId);
						removeNode(toolCall.input.nodeId);
						addToolOutput({
							tool: 'remove_node',
							toolCallId: toolCall.toolCallId,
							output: 'done',
						});
					} else if (toolCall.toolName === 'run_workflow') {
						await ensureCanvas(toolCall.input.workflowId);
						const hasTrigger = useEditorStore.getState().nodes.some(n => n.data.type === 'trigger');
						if (!hasTrigger) {
							addToolOutput({
								tool: 'run_workflow',
								toolCallId: toolCall.toolCallId,
								output: { runId: '', status: 'error' as const, steps: [{ label: 'Setup', status: 'error', error: 'No trigger node. Call add_node with agentId="trigger/manual" and actionKey="trigger/manual" first, then connect it to the first agent node.' }] },
							});
							return;
						}
						onWorkflowRun?.(toolCall.input.workflowId);
						const { stellarAddress } = toolCall.input;
						const run = stellarAddress
							? await confirmRun(stellarAddress)
							: await triggerRun();
						if (!run) {
							addToolOutput({
								tool: 'run_workflow',
								toolCallId: toolCall.toolCallId,
								output: { runId: '', status: 'success' as const, steps: [{ label: 'Payment', status: 'pending', output: 'Payment modal opened. User will confirm their Stellar wallet address and send it back.' }] },
							});
						} else {
							addToolOutput({
								tool: 'run_workflow',
								toolCallId: toolCall.toolCallId,
								output: {
									runId: run.id,
									status: (run.status === 'success' ? 'success' : 'error') as 'success' | 'error',
									steps: (run.nodeResults ?? []).map(r => ({
										label: r.label,
										status: r.status,
										output: r.output,
										...(r.error ? { error: r.error } : {}),
									})),
								},
							});
						}
					}
				} catch (err) {
					console.error('[onToolCall] error in', toolCall.toolName, err);
					addToolOutput({
						tool: toolCall.toolName as keyof ProvanceTools,
						toolCallId: toolCall.toolCallId,
						output: `error: ${err instanceof Error ? err.message : String(err)}`,
					});
				}
			},
			async onFinish({ message }) {
				for (const p of message.parts) {
					if (p.type === 'tool-create_workflow' && p.state === 'output-available') {
						await chatService.addOutput(chatId, { type: 'workflow', id: p.output.id });
					}
				}
				const all = messagesRef.current.some(m => m.id === message.id)
					? messagesRef.current.map(m => m.id === message.id ? message as ProvanceMessage : m)
					: [...messagesRef.current, message as ProvanceMessage];
				setMessages(all);
				await chatService.saveMessages(chatId, all);
				await queryClient.invalidateQueries({ queryKey: ['chats'] });
				await queryClient.invalidateQueries({ queryKey: ['chat-messages', chatId] });
			},
		});

	messagesRef.current = messages;

	return { messages, sendMessage, status, setMessages, stop };
}
