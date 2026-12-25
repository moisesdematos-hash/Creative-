"use client";

import {
  FileText,
  FolderOpen,
  Globe,
  Home,
  LayoutTemplate,
  Palette,
  Presentation,
  Settings,
  Share2,
  Sparkles,
  Upload,
  User,
  Workflow,
} from "lucide-react";
import { useState } from "react";

const SUGGESTIONS = [
  {
    label: "Apresentação",
    prompt: "Cria uma apresentação sobre inteligência artificial.",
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
  { label: "Início", icon: Home, active: true },
  { label: "Projetos recentes", icon: FolderOpen, active: false },
  { label: "Templates", icon: LayoutTemplate, active: false },
  { label: "Identidade visual", icon: Palette, active: false },
  { label: "Configurações", icon: Settings, active: false },
];

export default function HomePage() {
  const [prompt, setPrompt] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;
    setNotice(
      "Pedido registado na fundação (FASE 1). O motor de geração inteligente será ativado na FASE 2."
    );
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
              <button
                key={item.label}
                type="button"
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${
                  item.active
                    ? "bg-neutral-100 font-medium text-neutral-900"
                    : "text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-neutral-200 pt-4">
          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-neutral-600 transition hover:bg-neutral-50 hover:text-neutral-900"
          >
            <User className="h-4 w-4" />
            Perfil do utilizador
          </button>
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
              <button
                type="button"
                onClick={() =>
                  setNotice(
                    "Importação de PDF, DOCX, PPTX e URLs será ligada na FASE 5."
                  )
                }
                className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
              >
                <Upload className="h-4 w-4" />
                Importar material
              </button>

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-800"
              >
                <Sparkles className="h-4 w-4" />
                Criar
              </button>
            </div>
          </form>

          {notice && (
            <p className="mt-4 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-center text-sm text-neutral-700">
              {notice}
            </p>
          )}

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
