import { useCallback, useEffect, useRef, useState } from 'react';
import { ReactFlow, Background, BackgroundVariant, MiniMap } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { X, Maximize2, Minimize2, AlertCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { AgentNode } from '@/components/editor/AgentNode';
import { TriggerNode } from '@/components/editor/TriggerNode';
import { EditorEdge } from '@/components/editor/EditorEdge';
import { AddAgentModal } from '@/components/editor/AddAgentModal';
import { NodeConfigSheet } from '@/components/editor/NodeConfigSheet';
import { TriggerConfigSheet } from '@/components/editor/TriggerConfigSheet';
import { WorkflowRunModal } from '@/components/editor/WorkflowRunModal';
import { EmptyCanvasNode } from '@/components/editor/EmptyCanvasNode';
import { useEditorStore } from '@/stores/editor.store';
import { withChoiceSync } from '@/utils/editor.utils';
import { workflowService } from '@/services/workflow.service';

const nodeTypes = { agent: AgentNode, trigger: TriggerNode, choice: EmptyCanvasNode };
const edgeTypes = { provance: EditorEdge };

interface ChatWorkflowPanelProps {
	workflowId: string;
	onClose: () => void;
	onWalletConfirmed?: (address: string) => void;
}

const MIN_WIDTH = 400;

export function ChatWorkflowPanel({ workflowId, onClose, onWalletConfirmed }: ChatWorkflowPanelProps) {
	const { nodes, edges, onNodesChange, onEdgesChange, onConnect, initCanvas, setViewport, runModalOpen, confirmRun } = useEditorStore();
	const [minimapVisible, setMinimapVisible] = useState(false);
	const [maximized, setMaximized] = useState(false);
	const minimapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const [width, setWidth] = useState(() => window.innerWidth * 0.3);
	const dragStartX = useRef<number | null>(null);
	const dragStartWidth = useRef(window.innerWidth * 0.3);

	const onDragMouseDown = useCallback(
		(e: React.MouseEvent) => {
			e.preventDefault();
			dragStartX.current = e.clientX;
			dragStartWidth.current = width;
			const onMouseMove = (ev: MouseEvent) => {
				if (dragStartX.current === null) return;
				const maxWidth = window.innerWidth - 480;
				const delta = dragStartX.current - ev.clientX;
				setWidth(Math.min(maxWidth, Math.max(MIN_WIDTH, dragStartWidth.current + delta)));
			};
			const onMouseUp = () => {
				dragStartX.current = null;
				window.removeEventListener('mousemove', onMouseMove);
				window.removeEventListener('mouseup', onMouseUp);
			};
			window.addEventListener('mousemove', onMouseMove);
			window.addEventListener('mouseup', onMouseUp);
		},
		[width]
	);

	const { data: workflow, isError: workflowNotFound } = useQuery({
		queryKey: ['workflow', workflowId],
		queryFn: () => workflowService.getById(workflowId),
		staleTime: 30_000,
		retry: 0,
	});

	useEffect(() => {
		if (workflow) initCanvas(workflow);
	}, [workflow?.id]); // eslint-disable-line react-hooks/exhaustive-deps

	const initialViewport = workflow
		? (JSON.parse(localStorage.getItem(`provance_viewport_${workflow.id}`) ?? 'null') ?? workflow.viewport ?? { x: 0, y: 0, zoom: 1 })
		: { x: 0, y: 0, zoom: 1 };

	return (
		<div className={maximized ? 'fixed inset-0 z-50 flex flex-col bg-[#141414]' : 'relative flex flex-col border-l border-white/8 bg-[#141414] h-full'} style={maximized ? undefined : { width }}>
			{!maximized && (
				<div
					onMouseDown={onDragMouseDown}
					className="absolute left-0 top-0 bottom-0 w-1 cursor-ew-resize z-10 hover:bg-blue-500/60 transition-colors"
				/>
			)}
			{/* Header */}
			<div className="flex items-center h-12 shrink-0 border-b border-white/8 bg-[#111] justify-between">
				<div className="flex items-center gap-2 px-4 flex-1 min-w-0">
					<span className="text-[13px] text-white/80 font-medium font-manrope truncate">{workflow?.name ?? 'Workflow'}</span>
				</div>
				<div className="flex items-center gap-1 px-3 shrink-0">
					<button
						onClick={() => setMaximized(v => !v)}
						className="h-8 w-8 flex items-center justify-center hover:bg-white/8 rounded transition-colors cursor-pointer"
						title={maximized ? 'Minimize' : 'Maximize'}
					>
						{maximized
							? <Minimize2 size={20} strokeWidth={2} className="text-white/70" />
							: <Maximize2 size={20} strokeWidth={2} className="text-white/70" />
						}
					</button>
					<button
						onClick={onClose}
						className="h-8 w-8 flex items-center justify-center hover:bg-white/8 rounded transition-colors cursor-pointer"
					>
						<X size={20} strokeWidth={2} className="text-white/70" />
					</button>
				</div>
			</div>

			{/* Canvas + logs */}
			<div className="flex flex-col flex-1 min-h-0 overflow-hidden">
				<div className="relative flex-1 min-h-0 bg-[#141414] overflow-hidden">
					{workflow ? (
						<ReactFlow
							nodes={withChoiceSync(nodes)}
							edges={edges}
							onNodesChange={onNodesChange}
							onEdgesChange={onEdgesChange}
							onConnect={onConnect}
							nodeTypes={nodeTypes}
							edgeTypes={edgeTypes}
							defaultEdgeOptions={{ type: 'provance' }}
							defaultViewport={initialViewport}
							proOptions={{ hideAttribution: true }}
							snapToGrid
							snapGrid={[20, 20]}
							minZoom={0.1}
							maxZoom={4}
							onMoveStart={() => {
								if (minimapTimer.current) clearTimeout(minimapTimer.current);
								setMinimapVisible(true);
							}}
							onMoveEnd={(_, vp) => {
								setViewport(vp);
								minimapTimer.current = setTimeout(() => setMinimapVisible(false), 1000);
							}}
							style={{ background: 'transparent', width: '100%', height: '100%' }}
						>
							<Background variant={BackgroundVariant.Dots} gap={16} size={1} color="oklch(38.67% 0 89.88)" />
							<MiniMap
								position="bottom-right"
								pannable
								zoomable
								nodeColor="hsl(0,0%,45%)"
								nodeStrokeColor="transparent"
								nodeBorderRadius={4}
								maskColor="rgba(255,255,255,0.05)"
								style={{
									background: 'hsl(0,0%,13%)',
									border: '1px solid oklch(100% 0 89.88 / 0.12)',
									borderRadius: 4,
									overflow: 'hidden',
									opacity: minimapVisible ? 1 : 0,
									pointerEvents: minimapVisible ? 'auto' : 'none',
									transition: 'opacity 0.3s ease',
									marginBottom: 12,
									marginRight: 12,
									width: 160,
									height: 100,
								}}
							/>
						</ReactFlow>
					) : workflowNotFound ? (
						<div className="flex flex-col items-center justify-center h-full gap-3">
							<AlertCircle size={20} strokeWidth={1.5} className="text-white/20" />
							<p className="text-[13px] text-white/30">Workflow not found</p>
						</div>
					) : (
						<div className="flex items-center justify-center h-full">
							<p className="text-[12px] text-white/30">Loading...</p>
						</div>
					)}
					<AddAgentModal />
					<NodeConfigSheet />
					<TriggerConfigSheet />
					<WorkflowRunModal
						open={runModalOpen}
						onOpenChange={(o) => { if (!o) useEditorStore.setState({ runModalOpen: false }); }}
						paidNodes={nodes.filter(n => n.data.type === 'agent' && !!n.data.action.payment?.recipient).map(n => n.data)}
						onConfirm={(addr) => {
							if (onWalletConfirmed && addr) {
								useEditorStore.setState({ runModalOpen: false });
								onWalletConfirmed(addr);
							} else {
								void confirmRun(addr ?? undefined);
							}
						}}
					/>
				</div>
			</div>
		</div>
	);
}
