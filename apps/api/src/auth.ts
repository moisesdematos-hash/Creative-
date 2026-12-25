import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { ApiEnv } from "./env.js";

export interface AuthenticatedContext {
  userId: string;
  email: string | null;
  accessToken: string;
  supabase: SupabaseClient;
}

declare module "fastify" {
  interface FastifyRequest {
    authContext?: AuthenticatedContext;
  }
}

export function createUserSupabaseClient(env: ApiEnv, accessToken?: string): SupabaseClient | null {
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) {
    return null;
  }
  return createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: accessToken
      ? {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      : undefined,
  });
}

export async function requireAuth(
  request: FastifyRequest,
  reply: FastifyReply,
  env: ApiEnv
): Promise<void> {
  const authHeader = request.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    await reply.code(401).send({ error: "unauthorized", message: "Token de autenticação em falta." });
    return;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    await reply.code(401).send({ error: "unauthorized", message: "Token inválido." });
    return;
  }

  const supabase = createUserSupabaseClient(env, token);
  if (!supabase) {
    await reply.code(503).send({
      error: "auth_not_configured",
      message: "Supabase Auth não configurado neste ambiente.",
    });
    return;
  }

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    await reply.code(401).send({ error: "unauthorized", message: "Sessão inválida ou expirada." });
    return;
  }

  request.authContext = {
    userId: data.user.id,
    email: data.user.email ?? null,
    accessToken: token,
    supabase,
  };
}
