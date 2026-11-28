import { useState } from 'react';
import { CheckCircle2, XCircle, Loader2, ChevronDown, ChevronRight, Copy, Check, AlertCircle } from 'lucide-react';
import { JsonViewer } from '@textea/json-viewer';
import { useQuery } from '@tanstack/react-query';
import { useEditorStore } from '@/stores/editor.store';
import { workflowService, type WorkflowRun, type NodeRunResult } from '@/services/workflow.service';

function formatDuration(ms: number) {
   if (ms < 1000) return `${ms}ms`;
   return `${(ms / 1000).toFixed(1)}s`;
}

function timeAgo(iso: string) {
   const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
   if (diff < 60) return `${diff}s ago`;
   if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
   return `${Math.floor(diff / 3600)}h ago`;
}

function totalDuration(results: NodeRunResult[]) {
   return formatDuration(results.reduce((sum, r) => sum + r.durationMs, 0));
}

function getErrorHint(error: string): string {
   const e = error.toLowerCase();
   if (e.includes('pair not found')) return 'This token has no trading pair yet. Try again in a few minutes.';
   if (e.includes('required') && e.includes('token_address')) return 'A required field is missing. Open the node config and link the correct output.';
   if (e.includes('404')) return 'The resource was not found. The token or pair may not be indexed yet.';
   if (e.includes('429') || e.includes('rate limit')) return 'Too many requests. Wait a moment before running again.';
   if (e.includes('econnrefused') || e.includes('fetch failed')) return 'Could not reach the agent server. Make sure it is running.';
   if (e.includes('invalid_type') || e.includes('zod')) return 'A required field is missing or has the wrong format.';
   if (e.includes('api key') || e.includes('unauthorized') || e.includes('401')) return 'The API key is missing or incorrect.';
   return 'Something went wrong. Check the technical details below for more info.';
}

function ErrorBlock({ error }: { error: string }) {
   const [copied, setCopied] = useState(false);

   const copy = async () => {
      await navigator.clipboard.writeText(error);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
   };

   return (
      <div className="border border-red-500/20 overflow-hidden">
         <div className="px-3 py-1.5 bg-[#1a1a1a] border-b border-red-500/15 flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-red-400/70">Error</span>
            <button onClick={copy} className="flex items-center gap-1.5 px-2 py-0.5 rounded text-[12px] font-medium bg-white/8 text-white/90 hover:bg-white/14 hover:text-white transition-colors cursor-pointer">
               {copied
                  ? <><Check size={10} strokeWidth={2.5} className="text-green-400" /><span className="text-green-400">Copied</span></>
                  : <><Copy size={10} strokeWidth={2} /><span>Copy</span></>
               }
            </button>
         </div>
         <div className="p-3 font-mono text-[11px] text-red-300 leading-relaxed">{error}</div>
      </div>
   );
}

function DataBlock({ label, data }: { label: string; data: Record<string, unknown> }) {
   const [copied, setCopied] = useState(false);

   const copy = async () => {
      await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
   };

   return (
      <div className="border border-[#2a2a2a] overflow-hidden">
         <div className="px-3 py-1.5 bg-[#1a1a1a] border-b border-[#2a2a2a] flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-white/50">{label}</span>
            <button onClick={copy} className="flex items-center gap-1.5 px-2 py-0.5 rounded text-[12px] font-medium bg-white/8 text-white/90 hover:bg-white/14 hover:text-white transition-colors cursor-pointer">
               {copied
                  ? <><Check size={10} strokeWidth={2.5} className="text-green-400" /><span className="text-green-400">Copied</span></>
                  : <><Copy size={10} strokeWidth={2} /><span>Copy</span></>
               }
            </button>
         </div>
         <div className="p-2 max-h-[280px] overflow-y-auto bg-[#0f0f0f]">
            <JsonViewer
               value={data}
               theme="dark"
               defaultInspectDepth={1}
               rootName={false}
               displayDataTypes={false}
               displaySize={false}
               style={{ background: 'transparent', fontSize: '12px', fontFamily: 'var(--font-geist-mono)' }}
            />
         </div>
      </div>
   );
}

function NodeStep({ result, index, isLast }: { result: NodeRunResult; index: number; isLast: boolean }) {
   const [showDetails, setShowDetails] = useState(false);

   const dotColor =
      result.status === 'success' ? 'bg-green-500' :
      result.status === 'error' ? 'bg-red-400' :
      'bg-white/20';

   const statusColor =
      result.status === 'success' ? 'text-green-500 bg-green-500/10' :
      result.status === 'error' ? 'text-red-400 bg-red-400/10' :
      'text-white/40 bg-white/5';

   const statusLabel =
      result.status === 'success' ? 'Done' :
      result.status === 'error' ? 'Failed' :
      'Skipped';

   return (
      <div className="flex gap-3">
         <div className="flex flex-col items-center shrink-0 pt-1">
            <div className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
            {!isLast && <div className="w-px flex-1 bg-white/8 mt-1" />}
         </div>

         <div className={`flex-1 ${isLast ? 'pb-2' : 'pb-4'}`}>
            <div className="flex items-start gap-2 min-w-0 flex-wrap">
               <span className="text-[11px] text-white/50 shrink-0 font-medium mt-0.5">Step {index + 1}</span>
               <span className={`text-[13px] font-semibold flex-1 break-words min-w-0 ${result.status === 'skipped' ? 'text-white/50' : 'text-white'}`}>
                  {result.label}
               </span>
               <div className="flex items-center gap-2 shrink-0 ml-auto">
                  {result.status !== 'skipped' && (
                     <span className="text-[12px] text-white/60">{formatDuration(result.durationMs)}</span>
                  )}
                  <span className={`text-[12px] font-semibold px-2.5 py-0.5 rounded-full ${statusColor}`}>
                     {statusLabel}
                  </span>
               </div>
            </div>

            {result.status === 'skipped' && (
               <p className="text-[12px] text-white/50 mt-1">This step was skipped because a previous step failed.</p>
            )}

            {result.status === 'error' && result.error && (
               <p className="text-[13px] text-amber-400 mt-1.5 leading-relaxed">{getErrorHint(result.error)}</p>
            )}

            {result.status !== 'skipped' && (
               <button
                  onClick={() => setShowDetails(v => !v)}
                  className="flex items-center gap-1 mt-2 text-[12px] text-white/50 hover:text-white transition-colors cursor-pointer"
               >
                  <ChevronRight size={12} className={`transition-transform ${showDetails ? 'rotate-90' : ''}`} />
                  {showDetails ? 'Hide details' : 'View details'}
               </button>
            )}

            {showDetails && (
               <div className="mt-2 flex flex-col gap-2">
                  {result.error && <ErrorBlock error={result.error} />}
                  <DataBlock label="Input" data={result.input} />
                  {result.status === 'success' && <DataBlock label="Output" data={result.output} />}
               </div>
            )}
         </div>
      </div>
   );
}

function RunView({ run }: { run: WorkflowRun }) {
   const isRunning = run.status === 'running';
   const [expanded, setExpanded] = useState(isRunning);
   const succeeded = run.nodeResults.filter(r => r.status === 'success').length;
   const failed = run.nodeResults.filter(r => r.status === 'error').length;

   return (
      <div className="bg-[#111] border border-[#2a2a2a] rounded-md overflow-hidden w-full">
         <button
            onClick={() => setExpanded(v => !v)}
            className={`w-full flex items-center gap-3 px-4 py-3 transition-colors cursor-pointer text-left hover:bg-white/3 ${expanded ? 'bg-white/[0.04]' : ''}`}
         >
            {isRunning
               ? <Loader2 size={15} className="text-amber-400 shrink-0 animate-spin" />
               : run.status === 'success'
                  ? <CheckCircle2 size={15} className="text-green-500 shrink-0" />
                  : <XCircle size={15} className="text-red-400 shrink-0" />
            }

            <p className={`flex-1 text-[13px] font-medium ${isRunning ? 'text-amber-400' : run.status === 'success' ? 'text-white' : 'text-red-400'}`}>
               {isRunning ? 'Running workflow…' : run.status === 'success' ? 'Completed successfully' : 'Run failed'}
            </p>

            <p className="text-[12px] text-white/60 shrink-0">
               {timeAgo(run.startedAt)}
               {!isRunning && ` · ${totalDuration(run.nodeResults)} · ${run.nodeResults.length} step${run.nodeResults.length !== 1 ? 's' : ''}`}
            </p>

            <ChevronDown size={13} className={`shrink-0 text-white/50 transition-transform ${expanded ? 'rotate-180' : ''}`} />
         </button>

         {expanded && (
            <div className="px-4 pt-2 pb-1 border-t border-[#2a2a2a]">
               {!isRunning && (
                  <div className="flex items-center gap-3 mb-4 text-[12px] font-medium">
                     {succeeded > 0 && <span className="text-green-500">{succeeded} succeeded</span>}
                     {failed > 0 && <span className="text-red-400">{failed} failed</span>}
                  </div>
               )}
               {run.nodeResults.map((r, i) => (
                  <NodeStep key={`${r.nodeId}-${i}`} result={r} index={i} isLast={i === run.nodeResults.length - 1} />
               ))}
               {isRunning && run.nodeResults.length === 0 && (
                  <p className="text-[12px] text-white/60 pb-3">Waiting for first node…</p>
               )}
            </div>
         )}
      </div>
   );
}

export function WorkflowRunCard({ workflowId, runId }: { workflowId: string; runId?: string }) {
   const liveRuns = useEditorStore(s => s.runs);
   const activeRunId = useEditorStore(s => s.activeRunId);

   const liveRun = liveRuns.find(r => r.id === (runId ?? activeRunId));

   const { data: fetchedRuns, isError, isFetched } = useQuery({
      queryKey: ['workflow-runs', workflowId],
      queryFn: () => workflowService.getRuns(workflowId),
      enabled: !!workflowId && !!runId && !liveRun,
      staleTime: 5000,
      retry: 0,
   });

   const run = liveRun ?? (runId ? fetchedRuns?.find(r => r.id === runId) : undefined);

   // Workflow deleted (404) or runs returned but this run doesn't exist anymore
   if (isError || (isFetched && runId && !run)) {
      return (
         <div className="flex items-center gap-2.5 bg-[#141414] border border-[#222] rounded-md px-4 py-3 w-full">
            <AlertCircle size={16} className="shrink-0 text-white/60" />
            <span className="text-[13px] text-white/60">Workflow not found.</span>
         </div>
      );
   }

   if (!run) {
      return (
         <div className="flex items-center gap-2 bg-[#141414] border border-[#222] rounded-md px-4 py-3 text-[13px] text-white/60">
            <Loader2 size={13} className="text-amber-400 animate-spin" />
            Starting workflow…
         </div>
      );
   }

   return <RunView run={run} />;
}
