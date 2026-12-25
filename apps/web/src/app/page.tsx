"use client";

import {
  getThemeBySlug,
  SYSTEM_THEMES,
} from "@creative/design-system";
import {
  FileText,
  FolderOpen,
  Globe,
  Home,
  LayoutTemplate,
  Loader2,
  Palette,
  Presentation,
  Settings,
  Share2,
  Sparkles,
  Upload,
  User,
  Workflow,
} from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useRef, useState } from "react";

interface PlanOutlineItem {
  index: number;
  title: string;
  cardType: string;
  layoutId: string;
  purpose: string;
}

interface CreativePlanPreview {
  intent: string;
  projectType: string;
  aspectRatio: string;
  sectionCount: number;
  recommendedThemeSlug: string;
  estimatedCredits: number;
  outline: PlanOutlineItem[];
}

const SUGGESTIONS = [
  {
    label: "Apresentação",
    prompt: "Cria uma apresentação de 6 slides sobre inteligência artificial.",
    icon: Presentation,
  },
  {
    label: "Documento",
    prompt: "Cria um e-book sobre empreendedorismo.",
    icon: FileText,
  },
  {
    label: "Website",
    prompt: "Constrói uma landing page para o meu produto.",
    icon: Globe,
  },
  {
    label: "Carrossel",
    prompt: "Cria um carrossel para Instagram.",
    icon: Share2,
  },
  {
    label: "Diagrama",
    prompt: "Cria um fluxograma de onboarding de clientes.",
    icon: Workflow,
  },
];

const NAV_ITEMS = [
  { label: "Início", icon: Home, active: true, href: "/" },
  { label: "Landing Page", icon: Globe, active: false, href: "/landing" },
  { label: "Projetos recentes", icon: FolderOpen, active: false, href: "/projects" },
  { label: "Templates", icon: LayoutTemplate, active: false, href: "/studio" },
  { label: "Identidade visual", icon: Palette, active: false, href: "/studio" },
  { label: "Configurações", icon: Settings, active: false, href: "/projects" },
];

export default function HomePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [plan, setPlan] = useState<CreativePlanPreview | null>(null);
  const [selectedThemeSlug, setSelectedThemeSlug] = useState<string>("minimalista");

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setNotice(null);
    try {
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let binary = "";
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]!);
      }
      const dataBase64 = btoa(binary);
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
      const res = await fetch(`${apiBase}/api/v1/import/file`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type || "text/plain",
          dataBase64,
          targetType: "presentation",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message ?? "Falha ao importar ficheiro.");
      }
      window.localStorage.setItem(
        "creative.studio.draft.v1",
        JSON.stringify({
          title: data.document.title,
          themeSlug: selectedThemeSlug,
          cards: data.cards,
        })
      );
      router.push("/studio");
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : "Erro ao importar ficheiro."
      );
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function generateWithAi() {
    if (!plan || generating) return;
    setGenerating(true);
    setNotice(null);
    try {
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
      const res = await fetch(`${apiBase}/api/v1/projects/generate-draft`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          explicitType: plan.projectType,
          themeSlug: selectedThemeSlug,
        }),
      });
      if (!res.ok) {
        throw new Error("Falha ao gerar conteúdo com IA.");
      }
      const data = await res.json();
      window.localStorage.setItem(
        "creative.studio.draft.v1",
        JSON.stringify({
          title: data.title,
          themeSlug: data.themeSlug,
          cards: data.cards,
        })
      );
      router.push("/studio");
    } catch {
      openInStudio();
    } finally {
      setGenerating(false);
    }
  }

  function openInStudio() {
    if (!plan) return;
    const projectId = "550e8400-e29b-41d4-a716-446655440000";
    const cards = plan.outline.map((item, idx) => ({
      id: `550e8400-e29b-41d4-a716-${String(idx + 1).padStart(12, "0")}`,
      projectId,
      orderIndex: idx,
      cardType: item.cardType,
      layoutId: item.layoutId,
      semanticContent: {
        title: item.title,
        subtitle: item.purpose,
        bullets:
          item.cardType === "cover"
            ? undefined
            : [
                `Objetivo: ${item.purpose}`,
                `Tema: ${selectedThemeSlug}`,
              ],
      },
      styleOverrides: {},
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
    }));
    window.localStorage.setItem(
      "creative.studio.draft.v1",
      JSON.stringify({
        title: plan.intent,
        themeSlug: selectedThemeSlug,
        cards,
      })
    );
    router.push("/studio");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || loading) return;

    setLoading(true);
    setNotice(null);
    setPlan(null);

    try {
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
      const res = await fetch(`${apiBase}/api/v1/projects/plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim() }),
      });

      if (!res.ok) {
        throw new Error("Não foi possível gerar o plano neste momento.");
      }

      const data = (await res.json()) as { plan: CreativePlanPreview };
      setPlan(data.plan);
      setSelectedThemeSlug(data.plan.recommendedThemeSlug);
    } catch {
      setNotice(
        "API local indisponível em http://localhost:4000. Inicia @creative/api para pré-visualizar o plano inteligente."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-[#fafaf9] text-neutral-900">
      {/* Sidebar */}
      <aside className="hidden w-64 flex-col border-r border-neutral-200 bg-white px-4 py-6 md:flex">
        <div className="mb-8 flex items-center gap-2.5 px-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold tracking-[0.18em]">
            CREATIVE
          </span>
        </div>

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${
                  item.active
                    ? "bg-neutral-100 font-medium text-neutral-900"
                    : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-neutral-200 pt-4">
          <Link
            href="/login"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-neutral-600 transition hover:bg-neutral-50 hover:text-neutral-900"
          >
            <User className="h-4 w-4" />
            Entrar / Perfil
          </Link>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
        <div className="w-full max-w-2xl">
          <div className="mb-8 text-center">
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
              Imagine · Create · Transform · Publish
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
              O que vamos criar hoje?
            </h1>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-neutral-200 bg-white p-3 shadow-sm transition focus-within:border-neutral-400"
          >
            <textarea
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (notice) setNotice(null);
              }}
              rows={3}
              placeholder="Descreve uma apresentação, relatório, e-book, landing page ou carrossel..."
              className="w-full resize-none border-0 bg-transparent px-2 py-2 text-base text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
            />
            <div className="flex items-center justify-between border-t border-neutral-100 pt-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.pptx,.txt,.md,application/pdf,text/plain,text/markdown"
                onChange={(e) => void handleFileSelected(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={importing}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-60"
              >
                {importing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {importing ? "A importar..." : "Importar material"}
              </button>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Planear
              </button>
            </div>
          </form>

          {notice && (
            <p className="mt-4 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-center text-sm text-neutral-700">
              {notice}
            </p>
          )}

          {plan && (() => {
            const activeTheme = getThemeBySlug(selectedThemeSlug);
            return (
              <section
                className="mt-6 rounded-2xl border border-neutral-200 p-5 shadow-sm transition-colors"
                style={{
                  backgroundColor: activeTheme.tokens.colors.background,
                  color: activeTheme.tokens.colors.text,
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: activeTheme.tokens.colors.surface }}>
                  <div>
                    <p
                      className="text-xs font-medium uppercase tracking-wider"
                      style={{ color: activeTheme.tokens.colors.mutedText }}
                    >
                      Plano estruturado · {plan.projectType} · {plan.aspectRatio}
                    </p>
                    <h2 className="mt-0.5 text-base font-semibold">
                      {plan.intent}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-medium">
                    <span
                      className="rounded-full px-2.5 py-1"
                      style={{
                        backgroundColor: activeTheme.tokens.colors.surface,
                        color: activeTheme.tokens.colors.text,
                      }}
                    >
                      ~{plan.estimatedCredits} créditos
                    </span>
                    <button
                      type="button"
                      disabled={generating}
                      onClick={generateWithAi}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition hover:opacity-90 disabled:opacity-60"
                      style={{
                        backgroundColor: activeTheme.tokens.colors.accent,
                        color: activeTheme.tokens.colors.background,
                      }}
                    >
                      {generating && <Loader2 className="h-3 w-3 animate-spin" />}
                      {generating ? "A gerar com IA..." : "Gerar com IA →"}
                    </button>
                  </div>
                </div>

                {/* Live Theme Switcher */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {SYSTEM_THEMES.map((theme) => (
                    <button
                      key={theme.slug}
                      type="button"
                      onClick={() => setSelectedThemeSlug(theme.slug)}
                      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition"
                      style={{
                        borderColor:
                          selectedThemeSlug === theme.slug
                            ? activeTheme.tokens.colors.accent
                            : activeTheme.tokens.colors.surface,
                        backgroundColor: activeTheme.tokens.colors.surface,
                        color: activeTheme.tokens.colors.text,
                      }}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full ring-1 ring-current/30"
                        style={{ backgroundColor: theme.tokens.colors.accent }}
                      />
                      {theme.name}
                    </button>
                  ))}
                </div>

                <ol className="mt-4 space-y-2">
                  {plan.outline.map((item) => (
                    <li
                      key={item.index}
                      className="flex items-start justify-between gap-3 rounded-lg px-3 py-2 text-sm"
                      style={{
                        backgroundColor: activeTheme.tokens.colors.surface,
                      }}
                    >
                      <div>
                        <span className="font-medium">
                          {item.index + 1}. {item.title}
                        </span>
                        <p
                          className="text-xs"
                          style={{ color: activeTheme.tokens.colors.mutedText }}
                        >
                          {item.purpose}
                        </p>
                      </div>
                      <span
                        className="shrink-0 rounded border px-2 py-0.5 text-[11px]"
                        style={{
                          borderColor: activeTheme.tokens.colors.mutedText,
                          color: activeTheme.tokens.colors.text,
                        }}
                      >
                        {item.layoutId}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            );
          })()}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {SUGGESTIONS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setPrompt(item.prompt);
                    setNotice(null);
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-medium text-neutral-700 transition hover:border-neutral-400 hover:text-neutral-900"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
