import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { buildApp } from "./app.js";
import { loadEnv } from "./env.js";

function loadLocalEnvFile() {
  const candidates = [
    resolve(process.cwd(), ".env.local"),
    resolve(process.cwd(), "../../.env.local"),
  ];
  for (const file of candidates) {
    if (existsSync(file) && typeof process.loadEnvFile === "function") {
      process.loadEnvFile(file);
      break;
    }
  }
}

async function main() {
  loadLocalEnvFile();
  const env = loadEnv();
  const app = await buildApp(env);

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, "Shutting down creative-api");
    await app.close();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));

  await app.listen({ port: env.API_PORT, host: env.API_HOST });
}

main().catch((err) => {
  console.error("Fatal error starting creative-api:", err);
  process.exit(1);
});
