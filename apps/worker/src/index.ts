import { pino } from "pino";

const logger = pino({
  name: "creative-worker",
  level: process.env.LOG_LEVEL ?? "info",
});

async function startWorker() {
  logger.info(
    {
      queuesConfigured: Boolean(process.env.REDIS_URL),
      stage: "fase-1-foundation",
    },
    "CREATIVE worker initialized (ready for Fase 2 Creative Orchestrator queues)"
  );

  const shutdown = (signal: string) => {
    logger.info({ signal }, "Shutting down creative-worker gracefully");
    process.exit(0);
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

startWorker().catch((err) => {
  logger.error({ err }, "Fatal error starting creative-worker");
  process.exit(1);
});
