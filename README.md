# CREATIVE — Independent AI Creative Platform

> **Imagine. Create. Transform. Publish.**

Repositório independente do projeto **CREATIVE**, construído com arquitetura modular e totalmente separado de qualquer outro produto/repositório.

## Estrutura (Monorepo)

- `apps/web` — Next.js App Router (Universal Creative Workspace)
- `apps/api` — Fastify REST API v1 (Auth via Supabase JWT, RBAC, Pino logs, rate limit, helmet)
- `apps/worker` — Worker assíncrono preparado para filas do Creative Orchestrator (FASE 2)
- `packages/core-schema` — Contratos Zod e tipos TypeScript partilhados
- `packages/security` — Matriz RBAC, validação de uploads, proteção SSRF e audit log
- `packages/db` — Schema Drizzle ORM e migrations SQL aplicadas no Supabase (`xpeutctogxinfmywmjdn`)

## Comandos

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm test
```

## Estado Atual

- **FASE 0:** Discovery e Arquitetura — Aprovada.
- **FASE 1:** Foundation — Implementada (aguarda validação final e aprovação para FASE 2).
