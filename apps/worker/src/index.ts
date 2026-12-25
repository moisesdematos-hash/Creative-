import { Worker, type Job } from "bullmq";
import { pino } from "pino";

const logger = pino({
  name: "creative-worker",
  level: process.env.LOG_LEVEL ?? "info",
});

export interface CreativeQueuePayload {
  jobId: string;
  kind: "generate" | "import" | "export";
  workspaceId: string;
  projectId: string;
}

export const CREATIVE_QUEUE_NAME = "creative-jobs";

async function processCreativeJob(job: Job<CreativeQueuePayload>) {
  logger.info(
    { bullJobId: job.id, payload: job.data, attempt: job.attemptsMade + 1 },
    "Processing queued creative job"
  );

  // Handlers connect here to orchestrator/import/export pipelines in production Redis deployments.
  return {
    ok: true,
    jobId: job.data.jobId,
    kind: job.data.kind,
    processedAt: new Date().toISOString(),
  };
}

function parseRedisConnection(redisUrl: string) {
  const parsed = new URL(redisUrl);
  return {
    host: parsed.hostname || "127.0.0.1",
    port: parsed.port ? Number.parseInt(parsed.port, 10) : 6379,
    password: parsed.password || undefined,
    maxRetriesPerRequest: null as null,
  };
}

async function startWorker() {
  const redisUrl = process.env.REDIS_URL;

  if (!redisUrl) {
    logger.info(
      { queue: CREATIVE_QUEUE_NAME, mode: "standby-no-redis" },
      "REDIS_URL not set — worker running in standby mode (set REDIS_URL to attach BullMQ queue)"
    );
    const shutdown = (signal: string) => {
      logger.info({ signal }, "Shutting down creative-worker gracefully");
      process.exit(0);
    };
    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
    return;
  }

  const worker = new Worker<CreativeQueuePayload>(
    CREATIVE_QUEUE_NAME,
    processCreativeJob,
    {
      connection: parseRedisConnection(redisUrl),
      concurrency: Number.parseInt(process.env.WORKER_CONCURRENCY ?? "2", 10),
    }
  );

  worker.on("completed", (job) => {
    logger.info({ bullJobId: job.id, jobId: job.data.jobId }, "Creative job completed");
  });

  worker.on("failed", (job, err) => {
    logger.error(
      { bullJobId: job?.id, err: err.message },
      "Creative job failed (BullMQ retry/backoff active)"
    );
  });

  logger.info(
    { queue: CREATIVE_QUEUE_NAME, mode: "bullmq-active" },
    "CREATIVE BullMQ worker started"
  );

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "Closing BullMQ worker gracefully");
    await worker.close();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

startWorker().catch((err) => {
  logger.error({ err }, "Fatal error starting creative-worker");
  process.exit(1);
});
