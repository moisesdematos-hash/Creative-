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
import { TemplateGallery, type StarterTemplate } from "@/components/template-gallery";
import { ThemeToggle } from "@/components/theme-toggle";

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
  { label: "Administração", icon: Settings, active: false, href: "/admin" },
];

export default function HomePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [ebookUrl, setEbookUrl] = useState("");
  const [creatingEbook, setCreatingEbook] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [plan, setPlan] = useState<CreativePlanPreview | null>(null);
  const [selectedThemeSlug, setSelectedThemeSlug] = useState<string>("minimalista");
  const [chapterCount, setChapterCount] = useState<number>(6);
  const [wordsPerChapter, setWordsPerChapter] = useState<number>(300);

  async function handleUrlToEbook(e: React.FormEvent) {
    e.preventDefault();
    if (!ebookUrl.trim() || creatingEbook) return;
    setCreatingEbook(true);
    setNotice(null);
    try {
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL ?? "";
      const res = await fetch(`${apiBase}/api/v1/import/url-to-ebook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: ebookUrl.trim(),
          themeSlug: "editorial",
          chapterCount,
          wordsPerChapter,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message ?? "Não foi possível criar e-book a partir deste URL.");
      }
      window.localStorage.setItem(
        "creative.studio.draft.v1",
        JSON.stringify({
          title: data.title,
          themeSlug: data.themeSlug,
          cards: data.cards,
        })
      );
      router.push("/studio");
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : "Erro ao processar YouTube ou página web."
      );
    } finally {
      setCreatingEbook(false);
    }
  }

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
        process.env.NEXT_PUBLIC_API_URL ?? "";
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
        process.env.NEXT_PUBLIC_API_URL ?? "";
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

  function openTemplate(tpl: StarterTemplate) {
    window.localStorage.setItem(
      "creative.studio.draft.v1",
      JSON.stringify({
        title: tpl.title,
        themeSlug: tpl.themeSlug,
        cards: tpl.cards,
      })
    );
    router.push("/studio");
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
        process.env.NEXT_PUBLIC_API_URL ?? "";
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
        "API indisponível neste momento. Tenta novamente dentro de instantes."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="flex min-h-screen"
      style={{ backgroundColor: "var(--bg)", color: "var(--fg)" }}
    >
      {/* Sidebar */}
      <aside
        className="hidden w-64 flex-col border-r px-4 py-6 md:flex"
        style={{
          borderColor: "var(--border)",
          backgroundColor: "var(--bg-elevated)",
        }}
      >
        <div className="mb-8 flex items-center gap-2.5 px-2">
          <div className="btn-brand flex h-8 w-8 items-center justify-center rounded-lg">
            <Sparkles className="h-4 w-4" />
          </div>
          <span
            className="text-sm font-bold tracking-[0.16em]"
            style={{ color: "var(--accent)" }}
          >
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
                className="btn-press flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition"
                style={{
                  backgroundColor: item.active ? "var(--accent-soft)" : "transparent",
                  color: item.active ? "var(--accent-soft-fg)" : "var(--fg-muted)",
                  fontWeight: item.active ? 600 : 400,
                }}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3 border-t pt-4" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center justify-between px-2">
            <span className="text-xs" style={{ color: "var(--fg-subtle)" }}>
              Tema
            </span>
            <ThemeToggle />
          </div>
          <Link
            href="/login"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition hover:opacity-80"
            style={{ color: "var(--fg-muted)" }}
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
            <span
              className="mb-3 inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.1em]"
              style={{
                borderColor: "var(--accent-soft-border)",
                backgroundColor: "var(--accent-soft)",
                color: "var(--accent-soft-fg)",
              }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
              Imagine · Create · Transform · Publish
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              O que vamos <span className="text-brand-gradient">criar hoje?</span>
            </h1>
          </div>

          <form
            onSubmit={handleSubmit}
            className="surface-card rounded-2xl p-3 shadow-sm"
          >
            <textarea
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (notice) setNotice(null);
              }}
              rows={3}
              placeholder="Descreve uma apresentação, relatório, e-book, landing page ou carrossel..."
              className="w-full resize-none border-0 bg-transparent px-2 py-2 text-base focus:outline-none"
              style={{ color: "var(--fg)" }}
            />
            <div
              className="flex items-center justify-between border-t pt-3"
              style={{ borderColor: "var(--border)" }}
            >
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
                className="btn-press inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition disabled:opacity-60"
                style={{ color: "var(--accent)" }}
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
                className="btn-press btn-brand inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-60"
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

          {/* YouTube / Web Page → E-book */}
          <form
            onSubmit={(e) => void handleUrlToEbook(e)}
            className="surface-card mt-3 flex flex-col gap-2 rounded-2xl p-2.5 sm:flex-row sm:items-center"
          >
            <div className="flex flex-1 items-center gap-2 px-2">
              <Globe className="h-4 w-4 shrink-0" style={{ color: "var(--accent)" }} />
              <input
                type="url"
                value={ebookUrl}
                onChange={(e) => setEbookUrl(e.target.value)}
                placeholder="Cola um link do YouTube ou página web para criar um e-book..."
                className="w-full bg-transparent text-xs focus:outline-none sm:text-sm"
                style={{ color: "var(--fg)" }}
              />
            </div>
            <select
              aria-label="Número de capítulos"
              value={chapterCount}
              onChange={(e) => setChapterCount(Number(e.target.value))}
              className="shrink-0 rounded-xl border px-2.5 py-2 text-xs font-medium focus:outline-none"
              style={{
                borderColor: "var(--border)",
                backgroundColor: "var(--bg-elevated)",
                color: "var(--fg)",
              }}
            >
              {[4, 6, 8, 10, 12].map((n) => (
                <option key={n} value={n}>
                  {n} capítulos
                </option>
              ))}
            </select>
            <select
              aria-label="Palavras por capítulo"
              value={wordsPerChapter}
              onChange={(e) => setWordsPerChapter(Number(e.target.value))}
              className="shrink-0 rounded-xl border px-2.5 py-2 text-xs font-medium focus:outline-none"
              style={{
                borderColor: "var(--border)",
                backgroundColor: "var(--bg-elevated)",
                color: "var(--fg)",
              }}
            >
              {[150, 300, 600, 1000, 2000, 5000, 10000].map((w) => (
                <option key={w} value={w}>
                  {w.toLocaleString("pt-PT")} palavras/cap.
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={creatingEbook || !ebookUrl.trim()}
              className="btn-press inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
              style={{
                borderColor: "var(--accent-soft-border)",
                backgroundColor: "var(--accent-soft)",
                color: "var(--accent-soft-fg)",
              }}
            >
              {creatingEbook && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {creatingEbook ? "A criar e-book..." : "Gerar E-book →"}
            </button>
          </form>

          {notice && (
            <p
              className="surface-card mt-4 rounded-xl px-4 py-3 text-center text-sm"
              style={{ color: "var(--fg-muted)" }}
            >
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
                  className="btn-press inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition"
                  style={{
                    borderColor: "var(--border)",
                    backgroundColor: "var(--bg-elevated)",
                    color: "var(--fg-muted)",
                  }}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          <TemplateGallery onSelect={openTemplate} />
        </div>
      </main>
    </div>
  );
}
