"use client";

import { FolderOpen, LogOut, Plus, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
    <div className="min-h-screen bg-[#fafaf9] px-6 py-10 text-neutral-900">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-[0.18em]">
              CREATIVE
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {userEmail ? (
              <>
                <span className="text-xs text-neutral-500">{userEmail}</span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sair
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="rounded-lg bg-neutral-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-neutral-800"
              >
                Entrar
              </Link>
            )}
          </div>
        </header>

        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight">
            Projetos guardados
          </h1>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-neutral-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Novo projeto
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-neutral-500">A carregar projetos...</p>
        ) : !userEmail ? (
          <div className="rounded-2xl border border-neutral-200 bg-white p-10 text-center">
            <FolderOpen className="mx-auto h-8 w-8 text-neutral-400" />
            <p className="mt-3 text-sm text-neutral-700">
              Inicie sessão para ver e guardar os seus projetos na cloud.
            </p>
            <Link
              href="/login"
              className="mt-4 inline-block rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
            >
              Entrar agora
            </Link>
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-2xl border border-neutral-200 bg-white p-10 text-center">
            <FolderOpen className="mx-auto h-8 w-8 text-neutral-400" />
            <p className="mt-3 text-sm text-neutral-700">
              Ainda não tem projetos guardados na cloud.
            </p>
            <Link
              href="/studio"
              className="mt-4 inline-block rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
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
                className="rounded-xl border border-neutral-200 bg-white p-4 text-left transition hover:border-neutral-400"
              >
                <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-neutral-400">
                  <span>{p.type}</span>
                  <span>{p.status}</span>
                </div>
                <p className="mt-1.5 text-base font-semibold text-neutral-900">
                  {p.title}
                </p>
                <p className="mt-2 text-xs text-neutral-500">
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
