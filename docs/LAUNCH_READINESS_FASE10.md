# CREATIVE — Relatório de Auditoria e Prontidão (FASE 10)

> **Imagine. Create. Transform. Publish.**  
> **Repositório independente:** `creative-platform` (branch `main`)  
> **Base de dados/Auth/Storage:** Supabase `xpeutctogxinfmywmjdn` (PostgreSQL 17, `eu-west-1`)  
> **Custos externos ativados:** **\$0** (`REAL_BILLING_ENABLED = false`, `aiMode = mock-local`)

## 1. Resumo da Auditoria Técnica e Segurança

- **Supabase Security Advisor:** `0` alertas (`{"lints":[]}`).
- **Supabase Performance Advisor:** `0` erros e `0` warnings (apenas notas `INFO` de índices ainda não utilizados em BD vazia).
- **RLS Multi-tenant:** Ativo em todas as 15 tabelas públicas com funções `SECURITY DEFINER` em schema `private` não exposto (`is_workspace_member`, `has_workspace_role`).
- **Higiene Git:** Apenas `.env.example` versionado; `.env.local` excluído pelo `.gitignore`.
- **Proteção contra Prompt Injection e SSRF:** Implementada e testada em `@creative/security` e `@creative/import-engine`.
- **Proteção XSS:** Escape estrito (`escapeHtml`) em todos os renderizadores HTML/SVG (`presentation`, `document`, `website`, `social`, `diagram`).
- **Build, Typecheck e Testes:** `13/13` pacotes compilados, `typecheck` limpo e **`47/47` testes automatizados aprovados**.

## 2. Matriz dos 15 Cenários Obrigatórios

| # | Cenário Obrigatório | Estado | Evidência / Observação |
|---|---|---|---|
| 1 | Criar apresentação a partir de uma frase | Coberto (Unit + API) | `@creative/ai-orchestrator` + `POST /api/v1/projects/plan` |
| 2 | Criar documento a partir de PDF/texto | Parcial (Markdown/TXT/Paste) | `@creative/import-engine` pronto; extrator binário PDF/DOCX é próximo passo de produção |
| 3 | Criar website | Coberto (Unit) | `renderWebsiteHtml` com SEO/Open Graph e responsividade |
| 4 | Editar cartão através de IA | Coberto (Unit + UI `/studio`) | `applyDesignAgentInstruction` + `assertPatchWithinScope` |
| 5 | Substituir uma imagem | Estrutura pronta | `assets` + RLS + bucket `creative-assets` prontos; picker UI pós-v1 |
| 6 | Alterar tema | Coberto (Unit + UI) | 9 temas WCAG AA com troca não destrutiva na Home e `/studio` |
| 7 | Converter documento em apresentação | Coberto (Unit + API) | `transformDocumentToCards` preservando `sourceRefs` |
| 8 | Exportar PDF | Coberto (HTML `@page` print) | `renderPresentationHtml` e `renderDocumentHtml` (A4); render Chromium headless em worker para produção |
| 9 | Exportar PPTX | Coberto (Unit + API) | `exportPresentationToPptxBuffer` (`pptxgenjs`) + `POST /api/v1/export/pptx` (binário `PK`) |
| 10 | Recuperar versão anterior | Coberto (UI Undo/Redo + schema DB) | Histórico no `/studio` e tabela `project_versions` no Supabase |
| 11 | Recuperar tarefa interrompida | Coberto (Unit) | Recuperação parcial em `runGenerationPipeline` (`status: "partial"`) |
| 12 | Impedir acesso não autorizado | Coberto (API) | `401` verificado em `/workspaces`, `/projects`, `/projects/generate`, `/publications` |
| 13 | Isolamento entre utilizadores | Coberto (RLS + Store) | Políticas Supabase RLS + `getForUser` em `InMemoryJobStore` |
| 14 | Limites de utilização | Coberto (Unit) | `assertWithinBudget` (`ai-gateway`) + `assertSufficientCredits` (`billing-core`) |
| 15 | Falha de fornecedor de IA | Coberto (Unit) | Fallback automático entre providers testado em `@creative/ai-gateway` |

## 3. Guião de Benchmark Objetivo vs. Gamma

Para validar a ambição estratégica com evidências reais (sem afirmações subjetivas), executar os **10 prompts padrão** abaixo no **CREATIVE** e no **Gamma** medindo: passos até resultado, tempo total, consistência visual, precisão de edição localizada, fidelidade de conteúdo e qualidade da exportação PDF/PPTX.

1. Pitch deck de 10 slides para startup B2B SaaS.
2. Apresentação educativa de 8 slides sobre energia renovável.
3. Relatório executivo A4 a partir de um documento Markdown de 2.000 palavras.
4. Transformação do mesmo relatório numa apresentação de 7 slides.
5. Landing page responsiva para lançamento de produto digital.
6. Carrossel Instagram 4:5 (6 cartões) sobre produtividade.
7. Fluxograma de onboarding de clientes.
8. Edição localizada: *"Melhora apenas a capa para estilo luxo"*.
9. Edição localizada: *"Reduz o texto do cartão 3 sem perder informação"*.
10. Exportação PDF e PPTX editável seguida de abertura no PowerPoint/Keynote.

## 4. Checklist Pré-Produção Pública

- [ ] Adicionar chaves de fornecedores reais de LLM/imagem apenas no ambiente de servidor (com teto diário de gasto).
- [ ] Ativar instância Redis gerida para ligar o worker BullMQ (`apps/worker`).
- [ ] Executar suite E2E Playwright contra staging autenticado com dois utilizadores reais (teste cruzado IDOR em vivo).
- [ ] Adicionar parser binário de PDF/DOCX no `@creative/import-engine` em worker isolado.
- [ ] Ativar cobrança real **apenas** quando expressamente autorizado pelo proprietário do produto.
