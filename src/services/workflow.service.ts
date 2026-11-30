import { BaseApiService } from './api.service';

export interface WorkflowLog {
  time: string;
  level: 'info' | 'warn' | 'error';
  message: string;
}

export type WorkflowRun = {
  id: string;
  status: 'running' | 'success' | 'error';
  startedAt: string;
  nodeResults: NodeRunResult[];
};

export type NodeRunResult = {
  nodeId: string;
  label: string;
  status: 'success' | 'error' | 'skipped';
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  error?: string;
  startedAt: string;
  durationMs: number;
};

export type RunEvent =
  | { type: "node_start";       nodeId: string; input: Record<string, unknown> }
  | { type: "node_success";     nodeId: string; output: Record<string, unknown> }
  | { type: "node_error";       nodeId: string; error: string }
  | { type: "log";              level: "info" | "error"; message: string }
  | { type: "complete";         status: "success" | "error"; nodeResults: NodeRunResult[] }
  | { type: "stream_error" };

export type NodePayment = {
   amount: number;        // service fee (fixed)
   token: string;         // always USDC for now
   recipient?: string;    // agent's Stellar address — if set, gateway.pay() fires before this node
   capital_from?: string; // config param key that holds the trade capital amount
};

export interface WorkflowNode extends Record<string, unknown> {
   id: string;
   nodeId: string;
   type: "agent" | "trigger";
   position: { x: number; y: number };
   action: { key: string; label: string; endpoint?: string; x402?: boolean; payment?: NodePayment };
   label: string;
   image_url: string | null;
   config: Record<string, unknown>;
}

export interface WorkflowEdge {
   id: string;
   source: string;
   target: string;
}

export interface Workflow {
   id: string;
   name: string;
   description: string;
   published: boolean;
   runs: number;
   chat_id: string | null;
   canvas: {
      nodes: WorkflowNode[];
      edges: WorkflowEdge[];
   };
   viewport: { x: number; y: number; zoom: number };
   created_at: string;
   updated_at: string;
}

export interface CreateWorkflowInput {
   name: string;
   description?: string;
   chat_id?: string;
}

export interface UpdateWorkflowInput {
   name?: string;
   description?: string;
   canvas?: Workflow["canvas"];
   viewport?: Workflow["viewport"];
}

class WorkflowService extends BaseApiService {
   async getAll(): Promise<Workflow[]> {
      try {
         const res = await this.api.get<{ workflows: Workflow[] }>('/workflows');
         return res.data.workflows;
      } catch (error) {
         throw this.handleError(error);
      }
   }

   async getById(id: string): Promise<Workflow> {
      try {
         const res = await this.api.get<{ workflow: Workflow }>(`/workflows/${id}`);
         return res.data.workflow;
      } catch (error) {
         throw this.handleError(error);
      }
   }

   async create(input: CreateWorkflowInput): Promise<Workflow> {
      try {
         const res = await this.api.post<{ workflow: Workflow }>('/workflows', input);
         return res.data.workflow;
      } catch (error) {
         throw this.handleError(error);
      }
   }

   async update(id: string, input: UpdateWorkflowInput): Promise<Workflow> {
      try {
         const res = await this.api.patch<{ workflow: Workflow }>(`/workflows/${id}`, input);
         return res.data.workflow;
      } catch (error) {
         throw this.handleError(error);
      }
   }

   async remove(id: string): Promise<void> {
      try {
         await this.api.delete(`/workflows/${id}`);
      } catch (error) {
         throw this.handleError(error);
      }
   }

   async run(id: string, stellarAddress?: string): Promise<{ runId: string }> {
      try {
         const res = await this.api.post<{ runId: string }>(`/workflows/${id}/run`, { stellarAddress });
         return res.data;
      } catch (error) {
         throw this.handleError(error);
      }
   }

   async stopRun(runId: string): Promise<void> {
      try {
         await this.api.post(`/runs/${runId}/stop`, {});
      } catch {
         // best-effort — run may have already finished
      }
   }

   async getRuns(workflowId: string): Promise<WorkflowRun[]> {
      try {
         const res = await this.api.get<{ runs: WorkflowRun[] }>(`/workflows/${workflowId}/runs`);
         return res.data.runs;
      } catch {
         return [];
      }
   }

   async getTriggers(workflowId: string): Promise<WorkflowTrigger[]> {
      try {
         const res = await this.api.get<{ triggers: WorkflowTrigger[] }>(`/workflows/${workflowId}/triggers`);
         return res.data.triggers;
      } catch {
         return [];
      }
   }

   async createWebhookTrigger(workflowId: string): Promise<{ triggerId: string; webhookUrl: string }> {
      const res = await this.api.post<{ trigger: WorkflowTrigger }>(`/workflows/${workflowId}/triggers`, { name: "Webhook", type: "webhook" });
      const trigger = res.data.trigger;
      const apiBase = (this.api.defaults.baseURL ?? "").replace(/\/api\/v1\/?$/, "");
      return { triggerId: trigger.id, webhookUrl: `${apiBase}${trigger.webhook_path}` };
   }

   stream(runId: string, onEvent: (event: RunEvent) => void): () => void {
      const base = (this.api.defaults.baseURL ?? "").replace(/\/$/, "");
      const es = new EventSource(`${base}/runs/${runId}/stream`, { withCredentials: true });

      es.onmessage = (e) => {
         try {
            const event = JSON.parse(e.data) as RunEvent;
            onEvent(event);
            if (event.type === "complete") es.close();
         } catch { /* ignore malformed events */ }
      };

      es.onerror = () => {
         onEvent({ type: "stream_error" });
         es.close();
      };

      // Return a cleanup function so the caller can close the stream early
      return () => es.close();
   }
}

export interface WorkflowTrigger {
   id: string;
   name: string;
   type: "webhook" | "event";
   token_hint: string;
   webhook_path: string | null;
   event_name: string | null;
   enabled: boolean;
   last_triggered_at: string | null;
   created_at: string;
}

export const workflowService = new WorkflowService();
