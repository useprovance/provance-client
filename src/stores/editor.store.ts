import { create } from 'zustand';
import {
	addEdge,
	applyEdgeChanges,
	applyNodeChanges,
	type Connection,
	type Edge,
	type EdgeChange,
	type Node,
	type NodeChange,
} from '@xyflow/react';
import type {
	Workflow,
	RunEvent,
	WorkflowRun,
	WorkflowLog,
	WorkflowNode,
	NodeRunResult,
} from '@/services/workflow.service';
import { workflowService } from '@/services/workflow.service';

interface EditorStore {
	// canvas
	workflowId: string;
	nodes: Node<WorkflowNode>[];
	edges: Edge[];
	viewport: Workflow['viewport'];
	onNodesChange: (changes: NodeChange[]) => void;
	onEdgesChange: (changes: EdgeChange[]) => void;
	onConnect: (connection: Connection) => void;
	setViewport: (viewport: Workflow['viewport']) => void;
	initCanvas: (workflow: Workflow) => void;

	// add agent modal
	isModalOpen: boolean;
	sourceNodeId: string | null;
	openModal: (sourceNodeId?: string | null) => void;
	closeModal: () => void;
	addAgentNode: (
		agent: { agentId: string; label: string; image_url: string | null },
		action: WorkflowNode['action'],
		nodeId?: string
	) => string;
	removeNode: (nodeId: string) => void;

	// node config sheet
	isConfigOpen: boolean;
	configNodeId: string | null;
	openConfig: (nodeId: string) => void;
	closeConfig: () => void;
	updateNodeConfig: (nodeId: string, config: Record<string, unknown>) => void;

	// run & logs
	isRunning: boolean;
	activeRunId: string | null;
	runningNodeId: string | null;
	// Payment setup modal — opens when paid nodes are present and user hasn't selected a wallet yet
	runModalOpen: boolean;
	logsOpen: boolean;
	panelTab: 'logs' | 'runs';
	logs: WorkflowLog[];
	runs: WorkflowRun[];
	setLogsOpen: (open: boolean) => void;
	setPanelTab: (tab: 'logs' | 'runs') => void;
	clearLogs: () => void;
	clearRuns: () => void;
	// triggerRun: opens payment modal if paid nodes exist, otherwise runs immediately
	triggerRun: () => Promise<WorkflowRun | null>;
	// confirmRun: called after the user picks a wallet in the modal (or directly for free workflows)
	confirmRun: (stellarAddress?: string) => Promise<WorkflowRun | null>;
	stopRun: () => void;
}

export const useEditorStore = create<EditorStore>((set, get) => ({
	workflowId: '',
	nodes: [],
	edges: [],
	viewport: { x: 0, y: 0, zoom: 1 },
	isModalOpen: false,
	sourceNodeId: null,

	onNodesChange: changes =>
		set(state => ({
			nodes: applyNodeChanges(changes, state.nodes) as Node<WorkflowNode>[],
		})),

	onEdgesChange: changes =>
		set(state => ({ edges: applyEdgeChanges(changes, state.edges) })),

	onConnect: connection =>
		set(state => ({
			edges: addEdge({ ...connection, type: 'provance' }, state.edges),
		})),

	initCanvas: workflow => {
		const savedLogs = localStorage.getItem(`provance_logs_${workflow.id}`);
		const savedViewport = localStorage.getItem(
			`provance_viewport_${workflow.id}`
		);
		set({
			workflowId: workflow.id,
			nodes: workflow.canvas.nodes.map(n => ({
				id: n.id,
				type: n.type,
				position: n.position,
				data: n,
			})),
			edges: workflow.canvas.edges.map(e => ({ ...e, type: 'provance' })),
			runs: [],
			logs: savedLogs ? (JSON.parse(savedLogs) as WorkflowLog[]) : [],
			viewport: savedViewport
				? (JSON.parse(savedViewport) as Workflow['viewport'])
				: (workflow.viewport ?? { x: 0, y: 0, zoom: 1 }),
		});
		void workflowService.getRuns(workflow.id).then(runs => set({ runs }));
	},

	setViewport: viewport => set({ viewport }),

	isConfigOpen: false,
	configNodeId: null,

	openConfig: nodeId => set({ isConfigOpen: true, configNodeId: nodeId }),
	closeConfig: () => set({ isConfigOpen: false, configNodeId: null }),
	updateNodeConfig: (nodeId, config) =>
		set(state => ({
			nodes: state.nodes.map(n =>
				n.id === nodeId ? { ...n, data: { ...n.data, config } } : n
			),
		})),

	openModal: (sourceNodeId = null) => set({ isModalOpen: true, sourceNodeId }),

	closeModal: () => set({ isModalOpen: false, sourceNodeId: null }),

	isRunning: false,
	activeRunId: null,
	runningNodeId: null,
	runModalOpen: false,
	logsOpen: false,
	panelTab: 'logs',
	logs: [],
	runs: [],
	setLogsOpen: open => set({ logsOpen: open }),
	setPanelTab: tab => set({ panelTab: tab }),
	clearLogs: () => {
		const { workflowId } = get();
		localStorage.removeItem(`provance_logs_${workflowId}`);
		set({ logs: [] });
	},
	clearRuns: () => set({ runs: [] }),

	triggerRun: async () => {
		const { workflowId, nodes } = get();
		if (!workflowId) return null;

		// If any agent node has a Stellar payment recipient, open the wallet/approve modal first
		const hasPaidNodes = nodes.some(n => n.data.type === 'agent' && n.data.action.payment?.recipient);
		if (hasPaidNodes) {
			set({ runModalOpen: true });
			return null;
		}

		return get().confirmRun();
	},

	confirmRun: async (stellarAddress?: string) => {
		const { workflowId, nodes } = get();
		if (!workflowId) return null;

		set({ runModalOpen: false, isRunning: true, logsOpen: true, panelTab: 'runs' });

		let runId: string;
		try {
			const res = await workflowService.run(workflowId, stellarAddress);
			runId = res.runId;
			set({ activeRunId: runId });
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Failed to start run';
			set(s => ({
				isRunning: false,
				activeRunId: null,
				logs: [
					...s.logs,
					{
						time: new Date().toLocaleTimeString(),
						level: 'error' as const,
						message: msg,
					},
				],
			}));
			return null;
		}

		const startedAt = new Date().toISOString();

		// Push the in-progress run immediately so the runs table shows it live
		set(s => ({
			runs: [
				{ id: runId, status: 'running', startedAt, nodeResults: [] },
				...s.runs,
			],
		}));

		// Track per-node start time + input so we can build NodeRunResult on success/error
		const nodeStartData = new Map<
			string,
			{ startedAt: string; input: Record<string, unknown> }
		>();

		return new Promise<WorkflowRun | null>(resolve => {
			workflowService.stream(runId, (event: RunEvent) => {
				const time = new Date().toLocaleTimeString();
				if (event.type === 'log') {
					set(s => {
						const updated = [
							...s.logs,
							{ time, level: event.level, message: event.message },
						];
						localStorage.setItem(
							`provance_logs_${workflowId}`,
							JSON.stringify(updated)
						);
						return { logs: updated };
					});
				} else if (event.type === 'node_start') {
					nodeStartData.set(event.nodeId, {
						startedAt: new Date().toISOString(),
						input: event.input,
					});
					set({ runningNodeId: event.nodeId });
				} else if (
					event.type === 'node_success' ||
					event.type === 'node_error'
				) {
					const start = nodeStartData.get(event.nodeId);
					const nodeLabel =
						nodes.find(n => n.id === event.nodeId)?.data.label ??
						event.nodeId;
					const result: NodeRunResult = {
						nodeId: event.nodeId,
						label: nodeLabel,
						status: event.type === 'node_success' ? 'success' : 'error',
						input: start?.input ?? {},
						output: event.type === 'node_success' ? event.output : {},
						error: event.type === 'node_error' ? event.error : undefined,
						startedAt: start?.startedAt ?? new Date().toISOString(),
						durationMs: start
							? Date.now() - new Date(start.startedAt).getTime()
							: 0,
					};
					set(s => ({
						runningNodeId: null,
						runs: s.runs.map(r =>
							r.id === runId
								? { ...r, nodeResults: [...r.nodeResults, result] }
								: r
						),
					}));
				} else if (event.type === 'complete') {
					const finalRun: WorkflowRun = {
						id: runId,
						status: event.status,
						startedAt,
						nodeResults: event.nodeResults,
					};
					set(s => ({
						isRunning: false,
						activeRunId: null,
						runningNodeId: null,
						runs: s.runs.map(r => r.id === runId ? finalRun : r),
					}));
					resolve(finalRun);
				} else if (event.type === 'stream_error') {
					set(s => ({
						isRunning: false,
						activeRunId: null,
						runningNodeId: null,
						logs: [
							...s.logs,
							{
								time,
								level: 'error' as const,
								message: 'Lost connection to run stream',
							},
						],
					}));
					resolve(null);
				}
			});
		});
	},
	stopRun: () => {
		const { activeRunId } = get();
		if (activeRunId) void workflowService.stopRun(activeRunId);
		set({
			isRunning: false,
			activeRunId: null,
			runningNodeId: null,
		});
	},

	addAgentNode: (agent, action, nodeId) => {
		const newId = nodeId ?? crypto.randomUUID();
		const isTrigger = agent.agentId.startsWith("trigger/");

		set(state => {
			const { nodes, edges, sourceNodeId } = state;
			const sourceNode = sourceNodeId ? nodes.find(n => n.id === sourceNodeId) : null;
			const position = isTrigger
				? { x: 100, y: 100 }
				: sourceNode
					? { x: sourceNode.position.x, y: sourceNode.position.y + 220 }
					: { x: 100, y: 100 + nodes.length * 220 };

			const newNode: Node<WorkflowNode> = {
				id: newId,
				type: isTrigger ? 'trigger' : 'agent',
				position,
				data: {
					id: newId,
					nodeId: agent.agentId,
					type: isTrigger ? 'trigger' : 'agent',
					position,
					action,
					label: agent.label,
					image_url: agent.image_url,
					config: {},
				},
			};

			return {
				nodes: [...nodes, newNode],
				edges: !isTrigger && sourceNodeId
					? [...edges, { id: `e-${sourceNodeId}-${newId}`, source: sourceNodeId, target: newId, type: 'provance' }]
					: edges,
				isModalOpen: false,
				sourceNodeId: null,
			};
		});

		// Webhook: generate the URL immediately when added to canvas
		if (agent.agentId === "trigger/webhook") {
			const { workflowId } = get();
			if (workflowId) {
				workflowService.createWebhookTrigger(workflowId).then(({ triggerId, webhookUrl }) => {
					set(state => ({
						nodes: state.nodes.map(n =>
							n.id === newId
								? { ...n, data: { ...n.data, config: { triggerId, webhookUrl } } }
								: n
						),
					}));
				}).catch(() => {});
			}
		}

		return newId;
	},

	removeNode: nodeId => {
		set(state => ({
			nodes: state.nodes.filter(n => n.id !== nodeId),
			edges: state.edges.filter(
				e => e.source !== nodeId && e.target !== nodeId
			),
		}));
	},
}));

let saveTimer: ReturnType<typeof setTimeout> | null = null;

useEditorStore.subscribe((state, prev) => {
	if (state.viewport !== prev.viewport && state.workflowId) {
		localStorage.setItem(
			`provance_viewport_${state.workflowId}`,
			JSON.stringify(state.viewport)
		);
	}
	if (state.nodes === prev.nodes && state.edges === prev.edges) return;
	// TODO: slight stutter on first drag — clearTimeout/setTimeout fires on every mousemove, investigate debounce that doesn't reset mid-drag
	if (saveTimer) clearTimeout(saveTimer);
	saveTimer = setTimeout(() => {
		const { workflowId: storedId, nodes, edges } = useEditorStore.getState();
		const workflowId =
			storedId ||
			window.location.pathname.match(/\/workflows\/([^/]+)/)?.[1] ||
			'';
		if (!workflowId || nodes.length === 0) return;
		void workflowService.update(workflowId, {
			canvas: {
				nodes: nodes.map(n => ({
					...n.data,
					position: n.position,
				})) as WorkflowNode[],
				edges: edges.map(e => ({
					id: e.id,
					source: e.source,
					target: e.target,
				})),
			},
		});
	}, 2000);
});
