"use client";

import { FolderOpen, LogOut, Plus, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { createSupabaseBrowserClient } from "@/lib/supabase";

interface SavedProject {
  id: string;
  title: string;
  type: string;
  status: string;
  updated_at: string;
}

export default function ProjectsPage() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        setLoading(false);
        return;
      }
      setUserEmail(data.user.email ?? null);
      const { data: rows } = await supabase
        .from("projects")
        .select("id, title, type, status, updated_at")
        .is("deleted_at", null)
        .order("updated_at", { ascending: false });
      setProjects((rows as SavedProject[]) ?? []);
      setLoading(false);
    });
  }, []);

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    if (supabase) await supabase.auth.signOut();
    router.push("/");
  }

  async function handleOpenProject(project: SavedProject) {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    const { data: cards } = await supabase
      .from("cards")
      .select("id, project_id, order_index, card_type, layout_id, semantic_content_json, style_overrides_json, schema_version, updated_at")
      .eq("project_id", project.id)
      .order("order_index", { ascending: true });

    const mapped = (cards ?? []).map((c) => ({
      id: c.id,
      projectId: c.project_id,
      orderIndex: c.order_index,
      cardType: c.card_type,
      layoutId: c.layout_id,
      semanticContent: c.semantic_content_json,
      styleOverrides: c.style_overrides_json ?? {},
      schemaVersion: c.schema_version ?? 1,
      updatedAt: c.updated_at,
    }));

    window.localStorage.setItem(
      "creative.studio.draft.v1",
      JSON.stringify({
        projectId: project.id,
        title: project.title,
        themeSlug: "minimalista",
        cards: mapped,
      })
    );
    router.push("/studio");
  }

  return (
    <div
      className="min-h-screen px-6 py-10"
      style={{ backgroundColor: "var(--bg)", color: "var(--fg)" }}
    >
      <div className="mx-auto max-w-4xl">
        <header
          className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b pb-4"
          style={{ borderColor: "var(--border)" }}
        >
          <Link href="/landing" className="flex items-center gap-2.5">
            <div className="btn-brand flex h-8 w-8 items-center justify-center rounded-lg">
              <Sparkles className="h-4 w-4" />
            </div>
            <span
              className="text-sm font-bold tracking-[0.16em]"
              style={{ color: "var(--accent)" }}
            >
              CREATIVE
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {userEmail ? (
              <>
                <span className="text-xs" style={{ color: "var(--fg-muted)" }}>
                  {userEmail}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="btn-press inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium"
                  style={{
                    borderColor: "var(--border)",
                    backgroundColor: "var(--bg-elevated)",
                    color: "var(--fg)",
                  }}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sair
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="btn-press btn-brand rounded-xl px-3.5 py-1.5 text-xs font-semibold"
              >
                Entrar
              </Link>
            )}
          </div>
        </header>

        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight">
            Projetos <span className="text-brand-gradient">guardados</span>
          </h1>
          <Link
            href="/"
            className="btn-press btn-brand inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            Novo projeto
          </Link>
        </div>

        {loading ? (
          <p className="text-sm" style={{ color: "var(--fg-muted)" }}>
            A carregar projetos...
          </p>
        ) : !userEmail ? (
          <div className="surface-card rounded-2xl p-10 text-center">
            <FolderOpen className="mx-auto h-8 w-8" style={{ color: "var(--accent)" }} />
            <p className="mt-3 text-sm" style={{ color: "var(--fg-muted)" }}>
              Inicie sessão para ver e guardar os seus projetos na cloud.
            </p>
            <Link
              href="/login"
              className="btn-press btn-brand mt-4 inline-block rounded-xl px-5 py-2 text-sm font-semibold"
            >
              Entrar agora
            </Link>
          </div>
        ) : projects.length === 0 ? (
          <div className="surface-card rounded-2xl p-10 text-center">
            <FolderOpen className="mx-auto h-8 w-8" style={{ color: "var(--accent)" }} />
            <p className="mt-3 text-sm" style={{ color: "var(--fg-muted)" }}>
              Ainda não tem projetos guardados na cloud.
            </p>
            <Link
              href="/studio"
              className="btn-press btn-brand mt-4 inline-block rounded-xl px-5 py-2 text-sm font-semibold"
            >
              Abrir Presentation Studio
            </Link>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {projects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => void handleOpenProject(p)}
                className="surface-card surface-card-interactive rounded-xl p-4 text-left"
              >
                <div
                  className="flex items-center justify-between text-[11px] uppercase tracking-wider"
                  style={{ color: "var(--accent-soft-fg)" }}
                >
                  <span>{p.type}</span>
                  <span>{p.status}</span>
                </div>
                <p className="mt-1.5 text-base font-semibold">{p.title}</p>
                <p className="mt-2 text-xs" style={{ color: "var(--fg-muted)" }}>
                  Atualizado em {new Date(p.updated_at).toLocaleDateString("pt")}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
