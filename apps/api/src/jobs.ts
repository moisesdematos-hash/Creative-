import type { GenerationResult, OrchestratorEvent } from "@creative/ai-orchestrator";

export interface StoredJob {
  id: string;
  userId: string;
  workspaceId: string;
  projectId: string;
  idempotencyKey: string;
  status: GenerationResult["status"];
  events: OrchestratorEvent[];
  result?: GenerationResult;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export class InMemoryJobStore {
  private readonly jobs = new Map<string, StoredJob>();
  private readonly byIdempotency = new Map<string, string>();

  findByIdempotency(userId: string, idempotencyKey: string): StoredJob | undefined {
    const id = this.byIdempotency.get(`${userId}:${idempotencyKey}`);
    return id ? this.jobs.get(id) : undefined;
  }

  save(job: StoredJob): void {
    this.jobs.set(job.id, job);
    this.byIdempotency.set(`${job.userId}:${job.idempotencyKey}`, job.id);
  }

  getForUser(jobId: string, userId: string): StoredJob | undefined {
    const job = this.jobs.get(jobId);
    if (!job || job.userId !== userId) {
      return undefined;
    }
    return job;
  }
}
