import { describe, expect, it } from "vitest";
import { buildApp } from "./app.js";

const testEnv = {
  API_PORT: 4000,
  API_HOST: "127.0.0.1",
  API_CORS_ORIGIN: "http://localhost:3000",
  LOG_LEVEL: "error" as const,
};

describe("creative-api", () => {
  it("returns ok on GET /health", async () => {
    const app = await buildApp(testEnv);
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.status).toBe("ok");
    expect(body.service).toBe("creative-api");
    await app.close();
  });

  it("blocks unauthenticated access to protected routes", async () => {
    const app = await buildApp(testEnv);
    const ws = await app.inject({ method: "GET", url: "/api/v1/workspaces" });
    const proj = await app.inject({ method: "GET", url: "/api/v1/projects" });
    expect(ws.statusCode).toBe(401);
    expect(proj.statusCode).toBe(401);
    await app.close();
  });
});
