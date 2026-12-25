import {
  createProjectInputSchema,
  createWorkspaceInputSchema,
} from "@creative/core-schema";
import { buildAuditEvent } from "@creative/security";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyInstance } from "fastify";
import { createUserSupabaseClient, requireAuth } from "./auth.js";
import type { ApiEnv } from "./env.js";

export async function buildApp(env: ApiEnv): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      redact: ["req.headers.authorization", "req.headers.cookie"],
    },
    trustProxy: true,
    bodyLimit: 2 * 1024 * 1024,
  });

  await app.register(helmet, {
    contentSecurityPolicy: false,
  });

  await app.register(cors, {
    origin: env.API_CORS_ORIGIN.split(",").map((s) => s.trim()),
    credentials: true,
  });

  await app.register(rateLimit, {
    max: 120,
    timeWindow: "1 minute",
  });

  app.get("/health", async () => {
    return {
      status: "ok",
      service: "creative-api",
      version: "0.1.0",
      timestamp: new Date().toISOString(),
    };
  });

  app.get("/api/v1/themes", async (_request, reply) => {
    const supabase = createUserSupabaseClient(env);
    if (!supabase) {
      return reply.code(503).send({ error: "db_not_configured" });
    }
    const { data, error } = await supabase
      .from("themes")
      .select("id, slug, name, tokens_json, is_system")
      .eq("is_system", true)
      .order("name", { ascending: true });

    if (error) {
      app.log.error({ err: error }, "Failed to fetch system themes");
      return reply.code(500).send({ error: "themes_fetch_failed" });
    }
    return { themes: data ?? [] };
  });

  app.get(
    "/api/v1/workspaces",
    {
      preHandler: async (req, reply) => requireAuth(req, reply, env),
    },
    async (request, reply) => {
      const ctx = request.authContext!;
      const { data, error } = await ctx.supabase
        .from("workspaces")
        .select("id, name, slug, plan_tier, default_theme_id, created_at")
        .order("created_at", { ascending: false });

      if (error) {
        app.log.error({ err: error, userId: ctx.userId }, "Failed to list workspaces");
        return reply.code(500).send({ error: "workspaces_fetch_failed" });
      }
      return { workspaces: data ?? [] };
    }
  );

  app.post(
    "/api/v1/workspaces",
    {
      preHandler: async (req, reply) => requireAuth(req, reply, env),
    },
    async (request, reply) => {
      const ctx = request.authContext!;
      const parsed = createWorkspaceInputSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: "validation_error",
          issues: parsed.error.flatten(),
        });
      }

      const { data, error } = await ctx.supabase
        .from("workspaces")
        .insert({
          name: parsed.data.name,
          slug: parsed.data.slug,
          created_by: ctx.userId,
        })
        .select("id, name, slug, plan_tier, created_at")
        .single();

      if (error) {
        app.log.error({ err: error, userId: ctx.userId }, "Failed to create workspace");
        const status = error.code === "23505" ? 409 : 500;
        return reply.code(status).send({ error: "workspace_create_failed" });
      }

      app.log.info(
        buildAuditEvent({
          workspaceId: data.id,
          userId: ctx.userId,
          action: "workspace.created",
          resourceType: "workspace",
          resourceId: data.id,
          metadata: { slug: data.slug },
        }),
        "audit"
      );

      return reply.code(201).send({ workspace: data });
    }
  );

  app.get(
    "/api/v1/projects",
    {
      preHandler: async (req, reply) => requireAuth(req, reply, env),
    },
    async (request, reply) => {
      const ctx = request.authContext!;
      const query = request.query as { workspaceId?: string };
      let req = ctx.supabase
        .from("projects")
        .select("id, workspace_id, title, type, status, theme_id, aspect_ratio, created_at, updated_at")
        .is("deleted_at", null)
        .order("updated_at", { ascending: false });

      if (query.workspaceId) {
        req = req.eq("workspace_id", query.workspaceId);
      }

      const { data, error } = await req;
      if (error) {
        app.log.error({ err: error, userId: ctx.userId }, "Failed to list projects");
        return reply.code(500).send({ error: "projects_fetch_failed" });
      }
      return { projects: data ?? [] };
    }
  );

  app.post(
    "/api/v1/projects",
    {
      preHandler: async (req, reply) => requireAuth(req, reply, env),
    },
    async (request, reply) => {
      const ctx = request.authContext!;
      const parsed = createProjectInputSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: "validation_error",
          issues: parsed.error.flatten(),
        });
      }

      const { data, error } = await ctx.supabase
        .from("projects")
        .insert({
          workspace_id: parsed.data.workspaceId,
          title: parsed.data.title,
          type: parsed.data.type,
          theme_id: parsed.data.themeId ?? null,
          aspect_ratio: parsed.data.aspectRatio ?? "16:9",
          created_by: ctx.userId,
          status: "draft",
        })
        .select("id, workspace_id, title, type, status, theme_id, aspect_ratio, created_at")
        .single();

      if (error) {
        app.log.error({ err: error, userId: ctx.userId }, "Failed to create project");
        const status = error.code === "42501" ? 403 : 500;
        return reply.code(status).send({ error: "project_create_failed" });
      }

      app.log.info(
        buildAuditEvent({
          workspaceId: data.workspace_id,
          userId: ctx.userId,
          action: "project.created",
          resourceType: "project",
          resourceId: data.id,
          metadata: { type: data.type },
        }),
        "audit"
      );

      return reply.code(201).send({ project: data });
    }
  );

  return app;
}
