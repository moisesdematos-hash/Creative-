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
    expect(body.aiMode).toBe("mock-local");
    await app.close();
  });

  it("plans creative prompts via POST /api/v1/projects/plan", async () => {
    const app = await buildApp(testEnv);
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/projects/plan",
      payload: {
        prompt: "Cria uma apresentação executiva de 6 slides sobre inteligência artificial",
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.plan.projectType).toBe("presentation");
    expect(body.plan.sectionCount).toBe(6);
    expect(body.plan.recommendedThemeSlug).toBe("tecnologico");
    expect(body.plan.outline).toHaveLength(6);
    await app.close();
  });

  it("blocks unauthenticated access to protected routes and generation", async () => {
    const app = await buildApp(testEnv);
    const ws = await app.inject({ method: "GET", url: "/api/v1/workspaces" });
    const proj = await app.inject({ method: "GET", url: "/api/v1/projects" });
    const gen = await app.inject({
      method: "POST",
      url: "/api/v1/projects/generate",
      payload: {
        workspaceId: "550e8400-e29b-41d4-a716-446655440000",
        prompt: "Cria uma apresentação",
        idempotencyKey: "key-1234",
      },
    });
    expect(ws.statusCode).toBe(401);
    expect(proj.statusCode).toBe(401);
    expect(gen.statusCode).toBe(401);
    await app.close();
  });
});
