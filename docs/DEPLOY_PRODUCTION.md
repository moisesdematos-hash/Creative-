# Guia de Deploy em Produção — CREATIVE

> **Estado:** Pronto para deploy independente (`REAL_BILLING_ENABLED = false`).

## 1. Backend API (`apps/api`) — Railway / Render / Fly.io

Use o [Dockerfile](file:///c:/Users/HP/Desktop/EBOOKS%20PREMIUM/apps/api/Dockerfile) a partir da raiz do repositório.

**Variáveis de ambiente obrigatórias (apenas no servidor):**
```env
API_PORT=4000
API_HOST=0.0.0.0
API_CORS_ORIGIN=https://SEU-DOMINIO-WEB.vercel.app
LOG_LEVEL=info

SUPABASE_URL=https://xpeutctogxinfmywmjdn.supabase.co
SUPABASE_PUBLISHABLE_KEY=<sua_publishable_key>
SUPABASE_SECRET_KEY=<sua_secret_key_no_painel_do_provider>

GROQ_API_KEY=<sua_chave_groq>
GROQ_MODEL=qwen/qwen3.8-27b
GEMINI_API_KEY=<sua_chave_gemini>
GEMINI_MODEL=gemini-3.5-flash-lite
OPENROUTER_API_KEY=<opcional>
OPENROUTER_MODEL=openrouter/auto

AI_PROVIDER_ORDER=groq,gemini,openrouter,mock
AI_DAILY_BUDGET_USD=1.00
```

*Nota para PDF/PNG em container Docker:* instale o Chromium no container (ex.: `npx playwright-core install --with-deps chromium`) ou utilize imagem base Playwright oficial.

## 2. Frontend Web (`apps/web`) — Vercel

- Importe o repositório na **Vercel**.
- **Root Directory:** `apps/web`
- **Build Command:** `pnpm --filter @creative/web... build` (ou detetado automaticamente pelo monorepo Next.js/Turborepo).

**Variáveis de ambiente (públicas do browser):**
```env
NEXT_PUBLIC_SUPABASE_URL=https://xpeutctogxinfmywmjdn.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<sua_publishable_key>
NEXT_PUBLIC_API_URL=https://SUA-API.up.railway.app
```

**Nunca** coloque `SUPABASE_SECRET_KEY`, `GROQ_API_KEY`, `GEMINI_API_KEY` ou `OPENROUTER_API_KEY` em variáveis `NEXT_PUBLIC_*`.

## 3. Supabase — Ativar Google OAuth & Redirects

1. No painel do Supabase: **Authentication → URL Configuration**:
   - **Site URL:** `https://SEU-DOMINIO-WEB.vercel.app`
   - **Redirect URLs:** `https://SEU-DOMINIO-WEB.vercel.app/projects`
2. **Authentication → Providers → Google**:
   - Ative o provider com o Client ID & Client Secret do Google Cloud Console.

## 4. Verificação Pós-Deploy

1. `GET https://SUA-API.../health` deve devolver `status: "ok"` e `aiProviders: ["groq","gemini","mock-local"]`.
2. Abrir `https://SEU-DOMINIO-WEB/landing` (validar tema claro/escuro/sistema).
3. Criar uma apresentação em `/` → **Gerar com IA →** → **Publicar** → abrir `/p/[slug]` → testar **Copiar link**, **WhatsApp**, **LinkedIn** e **Duplicar no meu Studio**.
4. Abrir `/admin` e confirmar que os eventos de auditoria e o orçamento diário aparecem corretamente.
