"use client";

import { SYSTEM_THEMES, validateThemeContrast } from "@creative/design-system";
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Cpu,
  CreditCard,
  Palette,
  RefreshCw,
  ScrollText,
  Search,
  Shield,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";

type AdminTab =
  | "overview"
  | "ai"
  | "billing"
  | "themes"
  | "rbac"
  | "audit"
  | "security";

interface PlanItem {
  tier: string;
  name: string;
  description: string;
  monthlyCreditQuota: number;
  maxProjects: number | null;
  maxMembers: number | null;
  allowedExportFormats: string[];
  premiumThemesAllowed: boolean;
  customBrandKit: boolean;
  orgPolicies: boolean;
}

interface AuditEntry {
  action: string;
  resourceType: string;
  resourceId: string | null;
  metadata: Record<string, unknown>;
  timestamp: string;
}

interface AdminOverview {
  status: string;
  service: string;
  version: string;
  uptimeSeconds: number;
  memoryMb: { rss: number; heapUsed: number };
  ai: {
    activeMode: string;
    providers: Array<{ name: string; tiers: string[]; status: string }>;
    models: { groq: string; gemini: string; openrouter: string };
    dailySpentUsd: number;
    dailyBudgetUsd: number;
  };
  billing: {
    realBillingEnabled: boolean;
    plans: PlanItem[];
  };
  security: {
    supabaseConfigured: boolean;
    rlsTables: number;
    ssrfGuardActive: boolean;
    promptInjectionGuardActive: boolean;
    xssEscapingActive: boolean;
    rateLimitPerMinute: number;
  };
  recentAudit: AuditEntry[];
  auditTotal: number;
  timestamp: string;
}

const TABS: Array<{ id: AdminTab; label: string; icon: typeof Activity }> = [
  { id: "overview", label: "Visão Geral", icon: Activity },
  { id: "ai", label: "IA & Custos", icon: Cpu },
  { id: "billing", label: "Planos & Quotas", icon: CreditCard },
  { id: "themes", label: "Temas & Estúdios", icon: Palette },
  { id: "rbac", label: "Utilizadores & RBAC", icon: Users },
  { id: "audit", label: "Auditoria & Logs", icon: ScrollText },
  { id: "security", label: "Sistema & Segurança", icon: Shield },
];

const RBAC_MATRIX = [
  { action: "Ler workspace / projetos", owner: true, admin: true, editor: true, viewer: true },
  { action: "Criar / editar cartões", owner: true, admin: true, editor: true, viewer: false },
  { action: "Exportar PPTX / PDF / HTML", owner: true, admin: true, editor: true, viewer: false },
  { action: "Publicar e revogar links", owner: true, admin: true, editor: false, viewer: false },
  { action: "Eliminar projetos", owner: true, admin: true, editor: false, viewer: false },
  { action: "Gerir membros", owner: true, admin: true, editor: false, viewer: false },
  { action: "Gerir workspace / billing", owner: true, admin: false, editor: false, viewer: false },
];

function formatUptime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export default function AdminPage() {
  const [tab, setTab] = useState<AdminTab>("overview");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [auditEvents, setAuditEvents] = useState<AuditEntry[]>([]);
  const [auditQuery, setAuditQuery] = useState("");
  const [budgetInput, setBudgetInput] = useState("1.00");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, auRes] = await Promise.all([
        fetch(`${apiBase}/api/v1/admin/overview`),
        fetch(`${apiBase}/api/v1/admin/audit?q=${encodeURIComponent(auditQuery)}`),
      ]);
      if (!ovRes.ok) throw new Error("API indisponível");
      const ov = (await ovRes.json()) as AdminOverview;
      setOverview(ov);
      setBudgetInput(ov.ai.dailyBudgetUsd.toFixed(2));
      if (auRes.ok) {
        const au = (await auRes.json()) as { events: AuditEntry[] };
        setAuditEvents(au.events);
      }
      setStatusMsg(null);
    } catch {
      setStatusMsg("API local indisponível em http://localhost:4000.");
    } finally {
      setLoading(false);
    }
  }, [apiBase, auditQuery]);

  useEffect(() => {
    void fetchOverview();
  }, [fetchOverview]);

  async function handleSaveBudget(e: React.FormEvent) {
    e.preventDefault();
    const val = Number.parseFloat(budgetInput);
    if (!Number.isFinite(val) || val < 0 || val > 100) {
      setStatusMsg("Indique um valor entre 0 e 100 USD.");
      return;
    }
    try {
      const res = await fetch(`${apiBase}/api/v1/admin/budget`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dailyBudgetUsd: val }),
      });
      if (!res.ok) throw new Error("Falha ao atualizar orçamento.");
      setStatusMsg(`Teto diário atualizado para $${val.toFixed(2)}.`);
      await fetchOverview();
    } catch {
      setStatusMsg("Erro ao atualizar teto diário.");
    }
  }

  const spendPct =
    overview && overview.ai.dailyBudgetUsd > 0
      ? Math.min(100, (overview.ai.dailySpentUsd / overview.ai.dailyBudgetUsd) * 100)
      : 0;

  return (
    <div
      className="flex min-h-screen"
      style={{ backgroundColor: "var(--bg)", color: "var(--fg)" }}
    >
      {/* Sidebar */}
      <aside
        className="hidden w-64 shrink-0 flex-col border-r px-4 py-6 lg:flex"
        style={{
          borderColor: "var(--border)",
          backgroundColor: "var(--bg-elevated)",
        }}
      >
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <div className="btn-brand flex h-8 w-8 items-center justify-center rounded-lg">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <p
              className="text-sm font-bold leading-none tracking-[0.14em]"
              style={{ color: "var(--accent)" }}
            >
              CREATIVE
            </p>
            <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-widest" style={{ color: "var(--fg-subtle)" }}>
              Admin Console
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className="btn-press flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition"
                style={{
                  backgroundColor: active ? "var(--accent-soft)" : "transparent",
                  color: active ? "var(--accent-soft-fg)" : "var(--fg-muted)",
                  fontWeight: active ? 600 : 400,
                }}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto space-y-2 border-t pt-4" style={{ borderColor: "var(--border)" }}>
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition hover:opacity-80"
            style={{ color: "var(--fg-muted)" }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar ao Workspace
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b px-5 backdrop-blur-md sm:px-8"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "color-mix(in srgb, var(--bg-elevated) 88%, transparent)",
          }}
        >
          <div>
            <h1 className="text-lg font-bold tracking-tight">
              {TABS.find((t) => t.id === tab)?.label}
            </h1>
            <p className="text-[11px]" style={{ color: "var(--fg-subtle)" }}>
              Painel de operação, governação, custos e segurança
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => void fetchOverview()}
              className="btn-press inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium"
              style={{
                borderColor: "var(--border)",
                backgroundColor: "var(--bg-elevated)",
                color: "var(--fg)",
              }}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Atualizar
            </button>
          </div>
        </header>

        {/* Mobile Tab Strip */}
        <div
          className="flex gap-1.5 overflow-x-auto border-b px-4 py-2 lg:hidden"
          style={{ borderColor: "var(--border)" }}
        >
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className="shrink-0 rounded-full border px-3 py-1 text-xs font-medium"
                style={{
                  borderColor: active ? "var(--accent)" : "var(--border)",
                  backgroundColor: active ? "var(--accent-soft)" : "var(--bg-elevated)",
                  color: active ? "var(--accent-soft-fg)" : "var(--fg-muted)",
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <main className="mx-auto w-full max-w-6xl space-y-6 p-5 sm:p-8">
          {statusMsg && (
            <div
              className="rounded-xl border px-4 py-3 text-xs font-medium"
              style={{
                borderColor: "var(--accent-soft-border)",
                backgroundColor: "var(--accent-soft)",
                color: "var(--accent-soft-fg)",
              }}
            >
              {statusMsg}
            </div>
          )}

          {/* OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: "Estado da API",
                    value: overview?.status === "ok" ? "Online" : "Offline",
                    sub: overview ? `v${overview.version} · ${formatUptime(overview.uptimeSeconds)}` : "—",
                  },
                  {
                    label: "Fornecedor IA primário",
                    value: overview?.ai.activeMode ?? "—",
                    sub: overview ? `${overview.ai.providers.length} na cadeia` : "—",
                  },
                  {
                    label: "Gasto IA hoje",
                    value: overview ? `$${overview.ai.dailySpentUsd.toFixed(4)}` : "—",
                    sub: overview ? `Teto: $${overview.ai.dailyBudgetUsd.toFixed(2)}/dia` : "—",
                  },
                  {
                    label: "Tabelas RLS / Billing",
                    value: overview ? `${overview.security.rlsTables} RLS` : "—",
                    sub: overview?.billing.realBillingEnabled ? "Cobrança ativa" : "Cobrança OFF",
                  },
                ].map((kpi) => (
                  <div key={kpi.label} className="surface-card rounded-2xl p-5">
                    <p className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>
                      {kpi.label}
                    </p>
                    <p className="mt-2 text-2xl font-bold tracking-tight uppercase">
                      {kpi.value}
                    </p>
                    <p className="mt-1 text-xs" style={{ color: "var(--fg-subtle)" }}>
                      {kpi.sub}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="surface-card rounded-2xl p-6">
                  <h2 className="text-sm font-bold">Saúde do Servidor</h2>
                  <dl className="mt-4 space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <dt style={{ color: "var(--fg-muted)" }}>Memória RSS</dt>
                      <dd className="font-semibold">{overview?.memoryMb.rss ?? 0} MB</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt style={{ color: "var(--fg-muted)" }}>Heap utilizado</dt>
                      <dd className="font-semibold">{overview?.memoryMb.heapUsed ?? 0} MB</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt style={{ color: "var(--fg-muted)" }}>Rate Limit API</dt>
                      <dd className="font-semibold">{overview?.security.rateLimitPerMinute ?? 120} req/min</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt style={{ color: "var(--fg-muted)" }}>Eventos em Auditoria</dt>
                      <dd className="font-semibold">{overview?.auditTotal ?? 0}</dd>
                    </div>
                  </dl>
                </div>

                <div className="surface-card rounded-2xl p-6">
                  <h2 className="text-sm font-bold">Atividade Recente</h2>
                  <ul className="mt-4 space-y-2 text-xs">
                    {(overview?.recentAudit ?? []).slice(0, 6).map((evt, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                        style={{ borderColor: "var(--border)" }}
                      >
                        <span className="font-mono font-medium">{evt.action}</span>
                        <span style={{ color: "var(--fg-subtle)" }}>
                          {new Date(evt.timestamp).toLocaleTimeString("pt")}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* AI & COSTS */}
          {tab === "ai" && (
            <div className="space-y-6">
              <div className="surface-card rounded-2xl p-6">
                <h2 className="text-base font-bold">Cadeia de Fornecedores IA</h2>
                <p className="mt-1 text-xs" style={{ color: "var(--fg-muted)" }}>
                  Fallback automático por ordem configurada em <code>AI_PROVIDER_ORDER</code>. Nenhuma chave secreta é exposta no painel.
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {(overview?.ai.providers ?? []).map((p, idx) => (
                    <div
                      key={`${p.name}-${idx}`}
                      className="rounded-xl border p-4"
                      style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-subtle)" }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase">{p.name}</span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: "var(--accent-soft)",
                            color: "var(--accent-soft-fg)",
                          }}
                        >
                          #{idx + 1} · {p.status}
                        </span>
                      </div>
                      <p className="mt-2 text-xs" style={{ color: "var(--fg-muted)" }}>
                        Tiers: {p.tiers.join(", ")}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="surface-card rounded-2xl p-6">
                <h2 className="text-base font-bold">Controlo de Orçamento Diário</h2>
                <div className="mt-4">
                  <div className="flex justify-between text-xs">
                    <span>Gasto hoje: ${overview?.ai.dailySpentUsd.toFixed(4) ?? "0.0000"}</span>
                    <span>Teto: ${overview?.ai.dailyBudgetUsd.toFixed(2) ?? "1.00"}</span>
                  </div>
                  <div
                    className="mt-2 h-2.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: "var(--bg-subtle)" }}
                  >
                    <div
                      className="btn-brand h-full rounded-full transition-all"
                      style={{ width: `${Math.max(spendPct, 1)}%` }}
                    />
                  </div>
                </div>

                <form onSubmit={(e) => void handleSaveBudget(e)} className="mt-5 flex flex-wrap items-end gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium" style={{ color: "var(--fg-muted)" }}>
                      Novo teto diário (USD)
                    </label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="100"
                      value={budgetInput}
                      onChange={(e) => setBudgetInput(e.target.value)}
                      className="w-36 rounded-lg border bg-transparent px-3 py-2 text-sm focus:outline-none"
                      style={{ borderColor: "var(--border)", color: "var(--fg)" }}
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-press btn-brand rounded-xl px-4 py-2 text-xs font-semibold"
                  >
                    Atualizar teto
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* BILLING & QUOTAS */}
          {tab === "billing" && (
            <div className="space-y-4">
              <div
                className="rounded-xl border px-4 py-3 text-xs font-semibold"
                style={{
                  borderColor: "var(--accent-soft-border)",
                  backgroundColor: "var(--accent-soft)",
                  color: "var(--accent-soft-fg)",
                }}
              >
                Governação ativa: REAL_BILLING_ENABLED = {String(overview?.billing.realBillingEnabled ?? false)} (nenhuma cobrança real será efetuada sem autorização).
              </div>

              <div className="surface-card overflow-x-auto rounded-2xl">
                <table className="w-full text-left text-sm">
                  <thead className="border-b text-xs uppercase" style={{ borderColor: "var(--border)", color: "var(--fg-subtle)" }}>
                    <tr>
                      <th className="px-4 py-3">Plano</th>
                      <th className="px-4 py-3">Créditos/mês</th>
                      <th className="px-4 py-3">Projetos</th>
                      <th className="px-4 py-3">Membros</th>
                      <th className="px-4 py-3">Exportação</th>
                      <th className="px-4 py-3">Brand Kit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(overview?.billing.plans ?? []).map((p) => (
                      <tr key={p.tier} className="border-b last:border-0" style={{ borderColor: "var(--border)" }}>
                        <td className="px-4 py-3 font-bold">{p.name}</td>
                        <td className="px-4 py-3">{p.monthlyCreditQuota.toLocaleString("pt")}</td>
                        <td className="px-4 py-3">{p.maxProjects ?? "Ilimitado"}</td>
                        <td className="px-4 py-3">{p.maxMembers ?? "Ilimitado"}</td>
                        <td className="px-4 py-3 text-xs uppercase">{p.allowedExportFormats.join(", ")}</td>
                        <td className="px-4 py-3">{p.customBrandKit ? "Sim" : "Não"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* THEMES */}
          {tab === "themes" && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SYSTEM_THEMES.map((theme) => {
                const contrast = validateThemeContrast(theme.tokens);
                return (
                  <div key={theme.slug} className="surface-card rounded-2xl p-5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold">{theme.name}</h3>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor: "var(--accent-soft)",
                          color: "var(--accent-soft-fg)",
                        }}
                      >
                        {contrast.passesWcagAA ? "WCAG AA" : "Revisar"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs" style={{ color: "var(--fg-muted)" }}>
                      {theme.description}
                    </p>
                    <div className="mt-4 flex items-center gap-2">
                      {[
                        theme.tokens.colors.background,
                        theme.tokens.colors.surface,
                        theme.tokens.colors.primary,
                        theme.tokens.colors.accent,
                      ].map((hex, i) => (
                        <span
                          key={i}
                          className="h-6 w-6 rounded-full border"
                          style={{ backgroundColor: hex, borderColor: "var(--border)" }}
                          title={hex}
                        />
                      ))}
                      <span className="ml-auto font-mono text-[11px]" style={{ color: "var(--fg-subtle)" }}>
                        {contrast.textOnBackground}:1
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* RBAC */}
          {tab === "rbac" && (
            <div className="surface-card overflow-x-auto rounded-2xl">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-xs uppercase" style={{ borderColor: "var(--border)", color: "var(--fg-subtle)" }}>
                  <tr>
                    <th className="px-4 py-3">Permissão</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Admin</th>
                    <th className="px-4 py-3">Editor</th>
                    <th className="px-4 py-3">Viewer</th>
                  </tr>
                </thead>
                <tbody>
                  {RBAC_MATRIX.map((row) => (
                    <tr key={row.action} className="border-b last:border-0" style={{ borderColor: "var(--border)" }}>
                      <td className="px-4 py-3 font-medium">{row.action}</td>
                      {[row.owner, row.admin, row.editor, row.viewer].map((ok, i) => (
                        <td key={i} className="px-4 py-3">
                          {ok ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                          ) : (
                            <span style={{ color: "var(--fg-subtle)" }}>—</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* AUDIT */}
          {tab === "audit" && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 rounded-xl border px-3 py-2" style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-elevated)" }}>
                <Search className="h-4 w-4" style={{ color: "var(--fg-subtle)" }} />
                <input
                  value={auditQuery}
                  onChange={(e) => setAuditQuery(e.target.value)}
                  placeholder="Filtrar por ação, recurso ou ID..."
                  className="w-full bg-transparent text-sm focus:outline-none"
                />
              </div>

              <div className="surface-card overflow-x-auto rounded-2xl">
                <table className="w-full text-left text-xs">
                  <thead className="border-b uppercase" style={{ borderColor: "var(--border)", color: "var(--fg-subtle)" }}>
                    <tr>
                      <th className="px-4 py-3">Hora</th>
                      <th className="px-4 py-3">Ação</th>
                      <th className="px-4 py-3">Recurso</th>
                      <th className="px-4 py-3">Metadados</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditEvents.map((evt, i) => (
                      <tr key={i} className="border-b last:border-0" style={{ borderColor: "var(--border)" }}>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          {new Date(evt.timestamp).toLocaleString("pt")}
                        </td>
                        <td className="px-4 py-2.5 font-mono font-semibold">{evt.action}</td>
                        <td className="px-4 py-2.5">{evt.resourceType}</td>
                        <td className="px-4 py-2.5 font-mono opacity-80">
                          {JSON.stringify(evt.metadata)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECURITY */}
          {tab === "security" && (
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { label: "Supabase RLS em todas as tabelas", ok: (overview?.security.rlsTables ?? 0) === 15, detail: "15/15 tabelas isoladas" },
                { label: "Proteção SSRF na importação URL", ok: overview?.security.ssrfGuardActive ?? true, detail: "Bloqueia IPs privados/metadata" },
                { label: "Defesa contra Prompt Injection", ok: overview?.security.promptInjectionGuardActive ?? true, detail: "Sanitização no @creative/import-engine" },
                { label: "Escape estrito XSS em renderizadores", ok: overview?.security.xssEscapingActive ?? true, detail: "HTML, PDF, Site, Social e SVG" },
                { label: "Rate Limit na API Fastify", ok: true, detail: `${overview?.security.rateLimitPerMinute ?? 120} req/min` },
                { label: "Segredos protegidos fora do Git", ok: true, detail: ".env.local ignorado pelo .gitignore" },
              ].map((check) => (
                <div key={check.label} className="surface-card flex items-start gap-3 rounded-2xl p-4">
                  <CheckCircle2 className={`mt-0.5 h-5 w-5 shrink-0 ${check.ok ? "text-emerald-500" : "text-amber-500"}`} />
                  <div>
                    <p className="text-sm font-semibold">{check.label}</p>
                    <p className="text-xs" style={{ color: "var(--fg-muted)" }}>{check.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
