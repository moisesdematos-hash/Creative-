# Guia de Deploy em Produção — CREATIVE (Vercel All-in-One)

> **Estado:** Pronto para deploy como **um único serviço gratuito na Vercel** (`apps/web` inclui as 15 rotas `/api/v1/*` via Next.js App Router).  
> **Faturação real:** Desativada (`REAL_BILLING_ENABLED = false`).  
> **Repositório:** `https://github.com/moisesdematos-hash/Creative-.git` (branch `main`).

---

## 1. Deploy Principal na Vercel (Gratuito)

1. Aceda a [vercel.com/new](https://vercel.com/new) e importe o repositório **`moisesdematos-hash/Creative-`**.
2. Em **Project Settings / Build & Development**:
   - **Framework Preset:** `Next.js`
   - **Root Directory:** `apps/web`
   - **Build Command:** deixe o padrão (ou `pnpm --filter @creative/web... build`)
   - **Install Command:** deixe o padrão (`pnpm install`)
3. Em **Environment Variables**, adicione:

### Obrigatórias (Públicas — usadas pelo browser)
```env
NEXT_PUBLIC_SUPABASE_URL=https://xpeutctogxinfmywmjdn.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<sua_publishable_key>
```

### Obrigatórias (Servidor — NUNCA use prefixo `NEXT_PUBLIC_`)
```env
GROQ_API_KEY=<sua_chave_groq>
GROQ_MODEL=qwen/qwen3.8-27b
GEMINI_API_KEY=<sua_chave_gemini>
GEMINI_MODEL=gemini-3.5-flash-lite
AI_PROVIDER_ORDER=groq,gemini,openrouter,mock
AI_DAILY_BUDGET_USD=1.00
```

### Opcionais (Recomendadas)
```env
OPENROUTER_API_KEY=<opcional_chave_openrouter>
OPENROUTER_MODEL=openrouter/auto
SUPABASE_SECRET_KEY=<opcional_para_persistir_links_publicos_no_storage>
```

> **IMPORTANTE:** **NÃO** defina `NEXT_PUBLIC_API_URL` (deixe em branco/ausente). Assim o frontend chama automaticamente `/api/v1/*` no mesmo domínio da Vercel.

4. Clique em **Deploy**.

---

## 2. O que já corre 100% dentro da Vercel

Todas estas rotas estão em `apps/web/src/app/api/v1/`:

| Categoria | Rotas |
|---|---|
| Estado & Planos | `GET /api/v1/health`, `GET /api/v1/plans` |
| Planeamento & IA | `POST /api/v1/projects/plan`, `POST /api/v1/projects/generate-draft` |
| Studio & Agente | `POST /api/v1/studio/agent-edit`, `POST /api/v1/studio/generate-notes`, `POST /api/v1/assets/generate-visual` |
| Importação URL/YouTube | `POST /api/v1/import/url-to-ebook` |
| Exportação | `POST /api/v1/export/pptx`, `POST /api/v1/export/html` |
| Publicação | `POST /api/v1/publish-preview`, `GET/DELETE /api/v1/public/[slug]` |
| Administração | `GET /api/v1/admin/overview`, `GET /api/v1/admin/audit`, `PATCH /api/v1/admin/budget` |

---

## 3. Supabase — Configurar URLs & Google OAuth

1. No painel do Supabase: **Authentication → URL Configuration**
   - **Site URL:** `https://SEU-PROJETO.vercel.app`
   - **Redirect URLs:**
     - `https://SEU-PROJETO.vercel.app/projects`
     - `https://SEU-PROJETO.vercel.app/**`
2. *(Opcional)* **Authentication → Providers → Google**:
   - Ative com o *Client ID* e *Client Secret* do Google Cloud Console.
3. *(Recomendado)* Se configurar `SUPABASE_SECRET_KEY` na Vercel, os links públicos `/p/[slug]` ficam guardados no bucket `creative-exports` (`public-links/<slug>.json`) e sobrevivem a *cold starts* / redeploys.

---

## 4. Checklist de Verificação Pós-Deploy

1. `GET https://SEU-PROJETO.vercel.app/api/v1/health` → deve responder `status: "ok"`.
2. Abrir `/landing` → confirmar tema **Claro / Escuro / Sistema**.
3. Abrir `/` → escrever um prompt → **Planear** → **Gerar com IA →** → confirmar abertura no `/studio`.
4. No `/studio` → testar **Agente IA**, **Gerar visual IA**, **Exportar PPTX**, **Exportar HTML** e **Teleprompter (`T`)**.
5. Clicar em **Publicar** → abrir `/p/[slug]` → testar **Copiar link**, **WhatsApp**, **LinkedIn** e **Duplicar no meu Studio**.
6. Abrir `/admin` → confirmar métricas, orçamento diário e auditoria.

---

## 5. Worker / API Opcional (`apps/api`) — Apenas para tarefas pesadas

Apenas **3 endpoints** ficaram fora da Vercel por exigirem binários pesados que não são ideais em serverless gratuito:

- `POST /api/v1/export/pdf` (Chromium headless via Playwright)
- `POST /api/v1/export/png` (Chromium headless via Playwright)
- `POST /api/v1/import/file` (parsers binários PDF/DOCX/PPTX)

Se mais tarde quiser ativá-los em produção, basta subir `apps/api` com o `apps/api/Dockerfile` num container com Playwright/Chromium e apontar `NEXT_PUBLIC_API_URL` para esse serviço. Enquanto não precisar, o CREATIVE funciona perfeitamente só na Vercel.
