"use client";

import { applyDesignAgentInstruction } from "@creative/ai-orchestrator/design-agent";
import {
  addCard,
  duplicateCard,
  LAYOUT_CATALOG,
  removeCard,
  reorderCards,
  switchCardLayout,
  updateCardContent,
} from "@creative/card-engine";
import type { Card, CardType } from "@creative/core-schema";
import { getThemeBySlug, SYSTEM_THEMES } from "@creative/design-system";
import { renderPresentationHtml } from "@creative/renderer";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bold,
  CloudUpload,
  Copy,
  Download,
  Eye,
  FileDown,
  Globe,
  GripVertical,
  Highlighter,
  ImagePlus,
  Italic,
  Play,
  Plus,
  Redo2,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CoverBackdrop, MetricsBarChart } from "@/components/card-visuals";
import { EbookPowerTools } from "@/components/ebook-power-tools";
import { RichText } from "@/components/rich-text";
import { ThemeToggle } from "@/components/theme-toggle";
import { createSupabaseBrowserClient } from "@/lib/supabase";

const DRAFT_STORAGE_KEY = "creative.studio.draft.v1";
const DEFAULT_PROJECT_ID = "550e8400-e29b-41d4-a716-446655440000";

interface StudioDraft {
  title: string;
  themeSlug: string;
  cards: Card[];
}

const DEFAULT_CARDS: Card[] = [
  {
    id: "550e8400-e29b-41d4-a716-446655440010",
    projectId: DEFAULT_PROJECT_ID,
    orderIndex: 0,
    cardType: "cover",
    layoutId: "hero-centered",
    semanticContent: {
      title: "Apresentação CREATIVE",
      subtitle: "Imagine. Create. Transform. Publish.",
    },
    styleOverrides: {},
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440011",
    projectId: DEFAULT_PROJECT_ID,
    orderIndex: 1,
    cardType: "content",
    layoutId: "two-column-compare",
    semanticContent: {
      title: "Porque CREATIVE?",
      subtitle: "Menos esforço manual, mais consistência visual.",
      bullets: [
        "Conteúdo semântico separado da apresentação visual",
        "Troca instantânea de tema sem perder estrutura",
        "Edição direta simples com modo avançado opcional",
        "Exportação fiel pronta para impressão e PDF",
      ],
    },
    styleOverrides: {},
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440012",
    projectId: DEFAULT_PROJECT_ID,
    orderIndex: 2,
    cardType: "summary",
    layoutId: "synthesis-cards",
    semanticContent: {
      title: "Próximos Passos",
      subtitle: "Fluxo contínuo do rascunho à publicação.",
      bullets: [
        "Personaliza o título e pontos deste slide",
        "Experimenta layouts e temas no painel direito",
        "Clica em Apresentar ou Exportar HTML/PDF",
      ],
    },
    styleOverrides: {},
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
  },
];

const CARD_TYPES: CardType[] = [
  "cover",
  "section",
  "content",
  "comparison",
  "timeline",
  "metrics",
  "chart",
  "diagram",
  "summary",
  "cta",
];

export default function StudioPage() {
  const [title, setTitle] = useState("Apresentação CREATIVE");
  const [themeSlug, setThemeSlug] = useState("minimalista");
  const [cards, setCards] = useState<Card[]>(DEFAULT_CARDS);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [historyPast, setHistoryPast] = useState<Card[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<Card[][]>([]);
  const [advancedMode, setAdvancedMode] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [savedLabel, setSavedLabel] = useState("Guardado");
  const [versionNumber, setVersionNumber] = useState(1);
  const [agentInput, setAgentInput] = useState("");
  const [agentLoading, setAgentLoading] = useState(false);
  const [agentMessage, setAgentMessage] = useState<string | null>(null);
  const [cloudSaving, setCloudSaving] = useState(false);
  const [exportingPptx, setExportingPptx] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishedSlug, setPublishedSlug] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [previewRichText, setPreviewRichText] = useState(false);
  const [pngPreset, setPngPreset] = useState<
    "slide-16x9" | "instagram-portrait" | "instagram-square" | "instagram-story" | "linkedin-carousel"
  >("instagram-portrait");
  const [imagePrompt, setImagePrompt] = useState("");
  const [generatingVisual, setGeneratingVisual] = useState(false);
  const [generatingNotes, setGeneratingNotes] = useState(false);
  const [expandingChapter, setExpandingChapter] = useState(false);
  const [expandWords, setExpandWords] = useState(1000);
  const [powerToolsOpen, setPowerToolsOpen] = useState(false);
  const [showTeleprompter, setShowTeleprompter] = useState(true);
  const [presentSeconds, setPresentSeconds] = useState(0);
  const hydratedRef = useRef(false);

  // Load draft handed off from Home or previous session
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StudioDraft>;
        if (parsed.title) setTitle(parsed.title);
        if (parsed.themeSlug) setThemeSlug(parsed.themeSlug);
        if (Array.isArray(parsed.cards) && parsed.cards.length > 0) {
          setCards(parsed.cards);
        }
      }
    } catch {
      // Ignore invalid local drafts gracefully
    } finally {
      hydratedRef.current = true;
    }
  }, []);

  // Autosave to localStorage (only after initial draft hydration)
  useEffect(() => {
    if (!hydratedRef.current) return;
    const timer = window.setTimeout(() => {
      try {
        const draft: StudioDraft = { title, themeSlug, cards };
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
        setSavedLabel("Guardado");
      } catch {
        setSavedLabel("Erro ao guardar");
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [title, themeSlug, cards]);

  const commitCards = useCallback(
    (next: Card[]) => {
      setSavedLabel("A guardar...");
      setHistoryPast((past) => [...past.slice(-24), cards]);
      setHistoryFuture([]);
      setCards(next);
    },
    [cards]
  );

  const handleUndo = useCallback(() => {
    if (historyPast.length === 0) return;
    const prev = historyPast[historyPast.length - 1]!;
    setHistoryPast((p) => p.slice(0, -1));
    setHistoryFuture((f) => [cards, ...f]);
    setCards(prev);
    setSelectedIndex((i) => Math.min(i, prev.length - 1));
  }, [cards, historyPast]);

  const handleRedo = useCallback(() => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0]!;
    setHistoryFuture((f) => f.slice(1));
    setHistoryPast((p) => [...p, cards]);
    setCards(next);
    setSelectedIndex((i) => Math.min(i, next.length - 1));
  }, [cards, historyFuture]);

  // Fullscreen keyboard navigation & live timer
  useEffect(() => {
    if (!presenting) {
      setPresentSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setPresentSeconds((s) => s + 1);
    }, 1000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPresenting(false);
      if (e.key === "t" || e.key === "T") setShowTeleprompter((v) => !v);
      if (e.key === "ArrowRight" || e.key === " ") {
        setSelectedIndex((i) => Math.min(cards.length - 1, i + 1));
      }
      if (e.key === "ArrowLeft") {
        setSelectedIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [presenting, cards.length]);

  async function handleExpandChapter() {
    if (!activeCard || expandingChapter) return;
    const currentBody = activeCard.semanticContent.body ?? "";
    const currentWords = currentBody.trim()
      ? currentBody.trim().split(/\s+/).filter(Boolean).length
      : 0;
    if (currentWords >= 10000) {
      setAgentMessage("Este capítulo já atingiu a meta de 10 000 palavras.");
      return;
    }
    const safeTarget = Math.min(2000, Math.max(100, Number(expandWords) || 1000));
    const wordsToAdd = Math.min(safeTarget, 10000 - currentWords);
    setExpandingChapter(true);
    setAgentMessage(null);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "";
      const res = await fetch(`${apiBase}/api/v1/studio/expand-chapter`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: activeCard.semanticContent.title || title,
          subtitle: activeCard.semanticContent.subtitle,
          existingBody: currentBody,
          bullets: activeCard.semanticContent.bullets,
          wordsToAdd,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.addedText) {
        throw new Error(data.message ?? "Não foi possível expandir o capítulo.");
      }
      const nextBody = currentBody.trim()
        ? `${currentBody.trim()}\n\n${data.addedText}`
        : data.addedText;
      commitCards(
        updateCardContent(cards, activeCard.id, {
          body: nextBody,
        })
      );
      setVersionNumber((v) => v + 1);
      setAgentMessage(
        `+${data.appendedWords} palavras adicionadas (${data.provider}/${data.model}).`
      );
    } catch (err) {
      setAgentMessage(
        err instanceof Error ? err.message : "Erro ao expandir capítulo com IA."
      );
    } finally {
      setExpandingChapter(false);
    }
  }

  async function handleGenerateNotes() {
    if (generatingNotes) return;
    setGeneratingNotes(true);
    setAgentMessage("A gerar guião de orador com IA...");
    try {
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL ?? "";
      const res = await fetch(`${apiBase}/api/v1/studio/generate-notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, cards }),
      });
      if (!res.ok) throw new Error("Erro ao gerar guião.");
      const data = (await res.json()) as { provider: string; cards: Card[] };
      commitCards(data.cards);
      setAgentMessage(`Guião de orador gerado (${data.provider}). Ativa no modo Apresentar.`);
    } catch {
      setAgentMessage("Não foi possível gerar o guião neste momento.");
    } finally {
      setGeneratingNotes(false);
    }
  }

  const activeTheme = getThemeBySlug(themeSlug);
  const activeCard = cards[selectedIndex] ?? cards[0]!;

  function handleExportHtml() {
    const html = renderPresentationHtml({
      title,
      themeSlug,
      cards,
    });
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "creative"}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handlePublishLink() {
    if (publishing) return;
    setPublishing(true);
    try {
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL ?? "";
      const res = await fetch(`${apiBase}/api/v1/publish-preview`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, themeSlug, cards }),
      });
      if (!res.ok) throw new Error("Falha ao publicar.");
      const data = (await res.json()) as { slug: string };
      setPublishedSlug(data.slug);
      setSavedLabel("Publicado");
    } catch {
      setSavedLabel("Erro publicar");
    } finally {
      setPublishing(false);
    }
  }

  async function handleRevokeLink() {
    if (!publishedSlug) return;
    try {
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL ?? "";
      await fetch(`${apiBase}/api/v1/public/${encodeURIComponent(publishedSlug)}`, {
        method: "DELETE",
      });
      setPublishedSlug(null);
      setSavedLabel("Link revogado");
    } catch {
      setSavedLabel("Erro revogar");
    }
  }

  async function handleExportPdf() {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL ?? "";
      const res = await fetch(`${apiBase}/api/v1/export/pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, themeSlug, cards, format: "presentation" }),
      });
      if (!res.ok) throw new Error("Falha ao exportar PDF.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "creative"}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      setSavedLabel("PDF exportado");
    } catch {
      setSavedLabel("Erro PDF");
    } finally {
      setExportingPdf(false);
    }
  }

  async function handleExportPptx() {
    if (exportingPptx) return;
    setExportingPptx(true);
    try {
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL ?? "";
      const res = await fetch(`${apiBase}/api/v1/export/pptx`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, themeSlug, cards }),
      });
      if (!res.ok) throw new Error("Falha ao exportar PPTX.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "creative"}.pptx`;
      a.click();
      URL.revokeObjectURL(url);
      setSavedLabel("PPTX exportado");
    } catch {
      setSavedLabel("Erro PPTX");
    } finally {
      setExportingPptx(false);
    }
  }

  async function handleSaveCloud() {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setSavedLabel("Supabase off");
      return;
    }
    setCloudSaving(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        setSavedLabel("Faça login (/login)");
        return;
      }

      // Find or create default workspace
      const { data: workspaces } = await supabase
        .from("workspaces")
        .select("id")
        .limit(1);

      let workspaceId = workspaces?.[0]?.id;
      if (!workspaceId) {
        const slug = `ws-${userData.user.id.slice(0, 8)}`;
        const { data: createdWs, error: wsErr } = await supabase
          .from("workspaces")
          .insert({
            name: "O meu Workspace",
            slug,
            created_by: userData.user.id,
          })
          .select("id")
          .single();
        if (wsErr || !createdWs) throw wsErr ?? new Error("Erro ao criar workspace");
        workspaceId = createdWs.id;
      }

      const { data: createdProject, error: projErr } = await supabase
        .from("projects")
        .insert({
          workspace_id: workspaceId,
          title: title.slice(0, 150) || "Novo Projeto",
          type: "presentation",
          status: "ready",
          aspect_ratio: "16:9",
          created_by: userData.user.id,
        })
        .select("id")
        .single();
      if (projErr || !createdProject) throw projErr ?? new Error("Erro ao guardar projeto");

      const cardRows = cards.map((c, idx) => ({
        workspace_id: workspaceId,
        project_id: createdProject.id,
        order_index: idx,
        card_type: c.cardType,
        layout_id: c.layoutId,
        semantic_content_json: c.semanticContent,
        style_overrides_json: c.styleOverrides ?? {},
        schema_version: 1,
      }));
      const { error: cardsErr } = await supabase.from("cards").insert(cardRows);
      if (cardsErr) throw cardsErr;

      setSavedLabel("Guardado na cloud");
    } catch {
      setSavedLabel("Erro cloud");
    } finally {
      setCloudSaving(false);
    }
  }

  function handleAddCard() {
    const next = addCard(cards, {
      projectId: DEFAULT_PROJECT_ID,
      cardType: "content",
      semanticContent: {
        title: `Novo Slide ${cards.length + 1}`,
        subtitle: "Adiciona aqui a ideia principal deste cartão.",
        bullets: ["Ponto-chave 1", "Ponto-chave 2"],
      },
      atIndex: selectedIndex + 1,
    });
    commitCards(next);
    setSelectedIndex(selectedIndex + 1);
  }

  function handleDuplicate() {
    const next = duplicateCard(cards, activeCard.id);
    commitCards(next);
    setSelectedIndex(selectedIndex + 1);
  }

  function handleDelete() {
    if (cards.length <= 1) return;
    const next = removeCard(cards, activeCard.id);
    commitCards(next);
    setSelectedIndex(Math.max(0, selectedIndex - 1));
  }

  function handleMove(delta: -1 | 1) {
    const target = selectedIndex + delta;
    if (target < 0 || target >= cards.length) return;
    commitCards(reorderCards(cards, selectedIndex, target));
    setSelectedIndex(target);
  }

  function applyInlineFormat(token: "**" | "*" | "==") {
    const current = activeCard.semanticContent.subtitle ?? "";
    const wrapped = current.trim()
      ? `${current} ${token}destaque${token}`
      : `${token}destaque${token}`;
    commitCards(
      updateCardContent(cards, activeCard.id, { subtitle: wrapped })
    );
    setAgentMessage(`Formatação (${token === "**" ? "negrito" : token === "*" ? "itálico" : "destaque"}) aplicada ao subtítulo.`);
  }

  async function handleAgentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!agentInput.trim() || agentLoading) return;
    const instruction = agentInput.trim();
    setAgentLoading(true);
    setAgentMessage(null);

    try {
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL ?? "";
      const res = await fetch(`${apiBase}/api/v1/studio/agent-edit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instruction,
          cards,
          themeSlug,
          selectedCardId: activeCard.id,
          currentVersion: versionNumber,
        }),
      });
      if (!res.ok) throw new Error("API indisponível");
      const result = await res.json();
      if (result.newThemeSlug && result.newThemeSlug !== themeSlug) {
        setThemeSlug(result.newThemeSlug);
      }
      if (Array.isArray(result.affectedCardIds) && result.affectedCardIds.length > 0) {
        commitCards(result.cards);
      }
      setVersionNumber(result.newVersion);
      setAgentMessage(`v${result.newVersion}: ${result.summary}`);
    } catch {
      const fallback = applyDesignAgentInstruction({
        instruction,
        cards,
        themeSlug,
        selectedCardId: activeCard.id,
        currentVersion: versionNumber,
      });
      if (fallback.newThemeSlug !== themeSlug) {
        setThemeSlug(fallback.newThemeSlug);
      }
      if (fallback.affectedCardIds.length > 0) {
        commitCards(fallback.cards);
      }
      setVersionNumber(fallback.newVersion);
      setAgentMessage(`v${fallback.newVersion}: ${fallback.summary} (local)`);
    } finally {
      setAgentInput("");
      setAgentLoading(false);
    }
  }

  async function handleCardImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 4 * 1024 * 1024) {
      setAgentMessage("Use uma imagem (PNG/JPG/WebP) até 4 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) return;
      let imageUrl = dataUrl;

      // Upload to Supabase Storage bucket if user is signed in
      try {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          const { data: userData } = await supabase.auth.getUser();
          if (userData.user) {
            const path = `${userData.user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
            const { error } = await supabase.storage
              .from("creative-assets")
              .upload(path, file, { upsert: true });
            if (!error) {
              const { data: signed } = await supabase.storage
                .from("creative-assets")
                .createSignedUrl(path, 60 * 60 * 24 * 7);
              if (signed?.signedUrl) imageUrl = signed.signedUrl;
            }
          }
        }
      } catch {
        // Fallback to local data URL seamlessly
      }

      const next = cards.map((c) =>
        c.id === activeCard.id
          ? {
              ...c,
              styleOverrides: { ...c.styleOverrides, imageUrl },
              updatedAt: new Date().toISOString(),
            }
          : c
      );
      commitCards(next);
      setAgentMessage("Imagem adicionada ao cartão.");
    };
    reader.readAsDataURL(file);
  }

  function handleRemoveCardImage() {
    const next = cards.map((c) => {
      if (c.id !== activeCard.id) return c;
      const overrides = { ...c.styleOverrides };
      delete overrides.imageUrl;
      return { ...c, styleOverrides: overrides, updatedAt: new Date().toISOString() };
    });
    commitCards(next);
  }

  async function handleGenerateVisual(mode: "photo" | "illustration" | "svg" = "photo") {
    if (generatingVisual) return;
    setGeneratingVisual(true);
    setAgentMessage(
      mode === "svg"
        ? "A gerar arte vetorial..."
        : `A gerar ${mode === "illustration" ? "ilustração" : "foto"} com IA...`
    );
    try {
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL ?? "";
      const res = await fetch(`${apiBase}/api/v1/assets/generate-visual`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: activeCard.semanticContent.title || title,
          themeSlug,
          mode,
          customPrompt: imagePrompt.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error("Falha ao gerar visual.");
      const data = (await res.json()) as { imageUrl: string; source?: string };
      const next = cards.map((c) =>
        c.id === activeCard.id
          ? {
              ...c,
              styleOverrides: { ...c.styleOverrides, imageUrl: data.imageUrl },
              updatedAt: new Date().toISOString(),
            }
          : c
      );
      commitCards(next);
      setAgentMessage(
        data.source === "ai-photo"
          ? "Foto gerada por IA aplicada ao cartão."
          : data.source === "ai-illustration"
            ? "Ilustração gerada por IA aplicada ao cartão."
            : data.source === "svg-fallback"
              ? "Provedor externo indisponível; arte editorial SVG aplicada."
              : "Arte editorial SVG aplicada ao cartão."
      );
    } catch {
      setAgentMessage("Não foi possível gerar o visual neste momento.");
    } finally {
      setGeneratingVisual(false);
    }
  }

  async function handleExportPng() {
    try {
      const isSlide = pngPreset === "slide-16x9";
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL ?? "";
      const res = await fetch(`${apiBase}/api/v1/export/png`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          themeSlug,
          cards: [activeCard],
          format: isSlide ? "presentation" : "social",
          socialPresetId: isSlide ? "instagram-portrait" : pngPreset,
        }),
      });
      if (!res.ok) throw new Error("Erro ao exportar PNG.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "creative"}-${pngPreset}.png`;
      a.click();
      URL.revokeObjectURL(url);
      setSavedLabel("PNG exportado");
    } catch {
      setSavedLabel("Erro PNG");
    }
  }

  async function handleExportFormat(format: "document" | "website" | "social") {
    try {
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL ?? "";
      const res = await fetch(`${apiBase}/api/v1/export/html`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, themeSlug, cards, format }),
      });
      if (!res.ok) throw new Error("Erro ao exportar.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "creative"}-${format}.html`;
      a.click();
      URL.revokeObjectURL(url);
      setSavedLabel(`${format.toUpperCase()} exportado`);
    } catch {
      setSavedLabel("Erro exportação");
    }
  }

  if (presenting) {
    return (
      <div
        className="fixed inset-0 z-50 flex flex-col items-center justify-center p-8"
        style={{
          backgroundColor: activeTheme.tokens.colors.background,
          color: activeTheme.tokens.colors.text,
        }}
      >
        <button
          type="button"
          onClick={() => setPresenting(false)}
          className="fixed right-6 top-6 rounded-full border border-neutral-500/30 p-2 opacity-70 transition hover:opacity-100"
          aria-label="Sair da apresentação"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="w-full max-w-4xl">
          <h1
            className="text-4xl font-bold tracking-tight sm:text-5xl"
            style={{
              textAlign: activeCard.layoutId === "hero-centered" ? "center" : "left",
            }}
          >
            {activeCard.semanticContent.title}
          </h1>
          {activeCard.semanticContent.subtitle && (
            <p
              className="mt-4 text-xl"
              style={{
                color: activeTheme.tokens.colors.mutedText,
                textAlign: activeCard.layoutId === "hero-centered" ? "center" : "left",
              }}
            >
              {activeCard.semanticContent.subtitle}
            </p>
          )}
          {activeCard.semanticContent.bullets &&
            activeCard.semanticContent.bullets.length > 0 && (
              <ul
                className={`mt-8 grid gap-4 ${
                  activeCard.layoutId === "two-column-compare"
                    ? "sm:grid-cols-2"
                    : activeCard.layoutId === "synthesis-cards" ||
                        activeCard.layoutId === "horizontal-timeline"
                      ? "sm:grid-cols-3"
                      : "grid-cols-1"
                }`}
              >
                {activeCard.semanticContent.bullets.map((b, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl p-5 text-lg"
                    style={{
                      backgroundColor: activeTheme.tokens.colors.surface,
                      borderLeft: `4px solid ${activeTheme.tokens.colors.accent}`,
                    }}
                  >
                    {b}
                  </li>
                ))}
              </ul>
            )}
        </div>

        {showTeleprompter && activeCard.semanticContent.notes && (
          <div
            className="fixed bottom-16 mx-auto max-w-2xl rounded-2xl border px-5 py-3 text-center text-sm leading-relaxed shadow-lg backdrop-blur-md"
            style={{
              backgroundColor: "rgba(9,13,22,0.82)",
              borderColor: "rgba(255,255,255,0.16)",
              color: "#f8fafc",
            }}
          >
            {activeCard.semanticContent.notes}
          </div>
        )}

        <div className="fixed bottom-5 flex items-center gap-3 text-sm">
          <button
            type="button"
            disabled={selectedIndex === 0}
            onClick={() => setSelectedIndex((i) => Math.max(0, i - 1))}
            className="rounded-full border border-neutral-500/30 p-2 disabled:opacity-30"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span style={{ color: activeTheme.tokens.colors.mutedText }}>
            {selectedIndex + 1} / {cards.length}
          </span>
          <span className="font-mono text-xs opacity-70">
            {String(Math.floor(presentSeconds / 60)).padStart(2, "0")}:
            {String(presentSeconds % 60).padStart(2, "0")}
          </span>
          <button
            type="button"
            onClick={() => setShowTeleprompter((v) => !v)}
            className="rounded-full border border-neutral-500/30 px-2.5 py-1 text-[11px] font-medium opacity-80 hover:opacity-100"
            title="Mostrar/ocultar teleprompter (tecla T)"
          >
            {showTeleprompter ? "Ocultar guião" : "Guião"}
          </button>
          <button
            type="button"
            disabled={selectedIndex >= cards.length - 1}
            onClick={() =>
              setSelectedIndex((i) => Math.min(cards.length - 1, i + 1))
            }
            className="rounded-full border border-neutral-500/30 p-2 disabled:opacity-30"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex h-screen flex-col"
      style={{ backgroundColor: "var(--bg-subtle)", color: "var(--fg)" }}
    >
      {/* Top Bar */}
      <header
        className="flex h-14 shrink-0 items-center justify-between border-b px-4"
        style={{
          borderColor: "var(--border)",
          backgroundColor: "var(--bg-elevated)",
        }}
      >
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="btn-brand inline-flex h-8 w-8 items-center justify-center rounded-lg"
            title="Voltar ao início"
          >
            <Sparkles className="h-4 w-4" />
          </Link>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-48 rounded bg-transparent px-2 py-1 text-sm font-semibold focus:outline-none sm:w-64"
            style={{ color: "var(--fg)" }}
            aria-label="Título do projeto"
          />
          <span className="hidden text-xs sm:inline" style={{ color: "var(--fg-subtle)" }}>
            v{versionNumber} · {savedLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={handleUndo}
            disabled={historyPast.length === 0}
            className="rounded-lg p-1.5 text-neutral-600 hover:bg-neutral-100 disabled:opacity-30"
            title="Desfazer"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyFuture.length === 0}
            className="rounded-lg p-1.5 text-neutral-600 hover:bg-neutral-100 disabled:opacity-30"
            title="Refazer"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setAdvancedMode((v) => !v)}
            className={`hidden rounded-lg border px-2.5 py-1 text-xs font-medium sm:inline-flex ${
              advancedMode
                ? "border-neutral-900 bg-neutral-900 text-white"
                : "border-neutral-200 text-neutral-700 hover:bg-neutral-50"
            }`}
          >
            {advancedMode ? "Modo avançado" : "Modo simples"}
          </button>

          <button
            type="button"
            disabled={cloudSaving}
            onClick={() => void handleSaveCloud()}
            className="hidden items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-60 lg:inline-flex"
            title="Guardar na cloud Supabase"
          >
            <CloudUpload className="h-3.5 w-3.5" />
            {cloudSaving ? "A guardar..." : "Cloud"}
          </button>

          <button
            type="button"
            onClick={() => setPowerToolsOpen(true)}
            className="btn-press inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
            style={{
              borderColor: "var(--accent-soft-border)",
              backgroundColor: "var(--accent-soft)",
              color: "var(--accent-soft-fg)",
            }}
            title="PDF Editorial, EPUB, Mockup 3D, Auto-Expandir, Revisão Editorial, Versões e Funil"
          >
            <Sparkles className="h-3.5 w-3.5" />
            E-book Pro
          </button>

          <button
            type="button"
            disabled={exportingPptx}
            onClick={() => void handleExportPptx()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-60"
            title="Exportar PowerPoint editável"
          >
            <FileDown className="h-3.5 w-3.5" />
            {exportingPptx ? "A gerar..." : "PPTX"}
          </button>

          <button
            type="button"
            disabled={exportingPdf}
            onClick={() => void handleExportPdf()}
            className="hidden items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-60 sm:inline-flex"
            title="Exportar PDF real (Chromium headless)"
          >
            <Download className="h-3.5 w-3.5" />
            {exportingPdf ? "A gerar PDF..." : "PDF"}
          </button>

          <button
            type="button"
            disabled={publishing}
            onClick={() => void handlePublishLink()}
            className="hidden items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-60 md:inline-flex"
            title="Publicar link partilhável"
          >
            <Globe className="h-3.5 w-3.5" />
            {publishing ? "A publicar..." : "Publicar"}
          </button>

          <button
            type="button"
            onClick={() => setPresenting(true)}
            className="btn-press btn-brand inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
          >
            <Play className="h-3.5 w-3.5" />
            Apresentar
          </button>
        </div>
      </header>

      {publishedSlug && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs"
          style={{
            borderColor: "var(--accent-soft-border)",
            backgroundColor: "var(--accent-soft)",
            color: "var(--accent-soft-fg)",
          }}
        >
          <span>
            Publicado em:{" "}
            <strong className="font-mono">/p/{publishedSlug}</strong>
          </span>
          <div className="flex items-center gap-3">
            <Link
              href={`/p/${publishedSlug}`}
              target="_blank"
              className="font-semibold underline"
            >
              Abrir link →
            </Link>
            <button
              type="button"
              onClick={() => void handleRevokeLink()}
              className="font-medium opacity-80 hover:opacity-100"
            >
              Revogar
            </button>
          </div>
        </div>
      )}

      {/* 3-Pane Editor */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Pane: Slides */}
        <aside
          className="hidden w-56 shrink-0 flex-col border-r p-3 md:flex"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "var(--bg-elevated)",
          }}
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Cartões ({cards.length})
            </span>
            <button
              type="button"
              onClick={handleAddCard}
              className="inline-flex items-center gap-1 rounded-md bg-neutral-100 px-2 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-200"
            >
              <Plus className="h-3 w-3" />
              Novo
            </button>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {cards.map((card, i) => (
              <div
                key={card.id}
                draggable
                onDragStart={() => setDragIndex(i)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverIndex !== i) setDragOverIndex(i);
                }}
                onDragLeave={() => {
                  if (dragOverIndex === i) setDragOverIndex(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null && dragIndex !== i) {
                    commitCards(reorderCards(cards, dragIndex, i));
                    setSelectedIndex(i);
                  }
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                onClick={() => setSelectedIndex(i)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setSelectedIndex(i);
                }}
                className={`flex cursor-grab items-start gap-2 rounded-xl border p-2.5 text-left transition active:cursor-grabbing ${
                  i === selectedIndex
                    ? "border-orange-500 bg-orange-500/10"
                    : "border-neutral-200 hover:border-neutral-400"
                } ${dragOverIndex === i && dragIndex !== i ? "ring-2 ring-orange-500" : ""}`}
              >
                <GripVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-40" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between text-[10px] opacity-60">
                    <span>{i + 1}</span>
                    <span>{card.cardType}</span>
                  </div>
                  <p className="mt-1 truncate text-xs font-medium">
                    {card.semanticContent.title ?? `Slide ${i + 1}`}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-neutral-100 pt-2">
            <button
              type="button"
              onClick={() => handleMove(-1)}
              disabled={selectedIndex === 0}
              className="rounded p-1.5 text-neutral-600 hover:bg-neutral-100 disabled:opacity-30"
              title="Mover para cima"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleMove(1)}
              disabled={selectedIndex >= cards.length - 1}
              className="rounded p-1.5 text-neutral-600 hover:bg-neutral-100 disabled:opacity-30"
              title="Mover para baixo"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleDuplicate}
              className="rounded p-1.5 text-neutral-600 hover:bg-neutral-100"
              title="Duplicar cartão"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={cards.length <= 1}
              className="rounded p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-30"
              title="Remover cartão"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </aside>

        {/* Center Canvas */}
        <main className="flex flex-1 flex-col items-center justify-start gap-3 overflow-auto p-6 sm:p-8">
          {/* Inline Rich Formatting Toolbar */}
          <div
            className="flex items-center gap-1 rounded-xl border px-2 py-1 text-xs shadow-sm"
            style={{
              borderColor: "var(--border)",
              backgroundColor: "var(--bg-elevated)",
            }}
          >
            <button
              type="button"
              onClick={() => applyInlineFormat("**")}
              className="btn-press rounded-lg p-1.5 hover:opacity-80"
              title="Inserir negrito (**texto**)"
            >
              <Bold className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyInlineFormat("*")}
              className="btn-press rounded-lg p-1.5 hover:opacity-80"
              title="Inserir itálico (*texto*)"
            >
              <Italic className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyInlineFormat("==")}
              className="btn-press rounded-lg p-1.5 hover:opacity-80"
              title="Inserir destaque (==texto==)"
            >
              <Highlighter className="h-3.5 w-3.5" />
            </button>
            <span className="mx-1 h-4 w-px" style={{ backgroundColor: "var(--border)" }} />
            <button
              type="button"
              onClick={() => setPreviewRichText((v) => !v)}
              className="btn-press inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium"
              style={{
                backgroundColor: previewRichText ? "var(--accent-soft)" : "transparent",
                color: previewRichText ? "var(--accent-soft-fg)" : "var(--fg-muted)",
              }}
            >
              <Eye className="h-3.5 w-3.5" />
              {previewRichText ? "Editar" : "Pré-visualizar"}
            </button>
            <span className="mx-1 hidden h-4 w-px sm:inline-block" style={{ backgroundColor: "var(--border)" }} />
            <div className="hidden items-center gap-1 sm:flex">
              {(
                [
                  ["hero-centered", "Capa"],
                  ["split-image-right", "Split"],
                  ["two-column-compare", "2 Col."],
                  ["horizontal-timeline", "Timeline"],
                  ["synthesis-cards", "Grelha"],
                  ["editorial-stack", "Editorial"],
                ] as const
              ).map(([lid, label]) => (
                <button
                  key={lid}
                  type="button"
                  onClick={() =>
                    commitCards(switchCardLayout(cards, activeCard.id, lid))
                  }
                  className="rounded-lg px-2 py-1 text-[11px] font-medium transition hover:opacity-80"
                  style={{
                    backgroundColor:
                      activeCard.layoutId === lid
                        ? "var(--accent-soft)"
                        : "transparent",
                    color:
                      activeCard.layoutId === lid
                        ? "var(--accent-soft-fg)"
                        : "var(--fg-muted)",
                  }}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  const cycle = [
                    "split-image-right",
                    "two-column-compare",
                    "horizontal-timeline",
                    "synthesis-cards",
                    "editorial-stack",
                  ];
                  const next = cards.map((c, idx) =>
                    idx === 0 || c.cardType === "cover"
                      ? { ...c, layoutId: "hero-centered" }
                      : { ...c, layoutId: cycle[(idx - 1) % cycle.length]! }
                  );
                  commitCards(next);
                  setAgentMessage("Layouts alternados automaticamente em todo o projeto!");
                }}
                className="ml-1 inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold"
                style={{
                  borderColor: "var(--accent-soft-border)",
                  color: "var(--accent-soft-fg)",
                }}
                title="Alternar layouts automaticamente em todos os cartões"
              >
                <Sparkles className="h-3 w-3" /> Variar
              </button>
            </div>
          </div>

          <div
            className="relative min-h-[420px] w-full max-w-4xl overflow-hidden rounded-2xl border border-neutral-200/80 p-8 shadow-sm transition-colors sm:p-12"
            style={{
              backgroundColor: activeTheme.tokens.colors.background,
              color: activeTheme.tokens.colors.text,
            }}
          >
            {(activeCard.cardType === "cover" ||
              activeCard.layoutId === "hero-centered") && (
              <CoverBackdrop theme={activeTheme} />
            )}
            <div className="relative flex flex-col justify-center">
              <textarea
                rows={2}
                value={activeCard.semanticContent.title ?? ""}
                onChange={(e) =>
                  commitCards(
                    updateCardContent(cards, activeCard.id, {
                      title: e.target.value,
                    })
                  )
                }
                placeholder="Título do cartão"
                className="w-full resize-none bg-transparent text-2xl font-bold leading-tight tracking-tight focus:outline-none sm:text-3xl"
                style={{
                  textAlign:
                    activeCard.layoutId === "hero-centered" ? "center" : "left",
                }}
              />

              {previewRichText ? (
                <p
                  className="mt-2 text-base leading-relaxed sm:text-lg"
                  style={{
                    color: activeTheme.tokens.colors.mutedText,
                    textAlign:
                      activeCard.layoutId === "hero-centered" ? "center" : "left",
                  }}
                >
                  <RichText
                    text={activeCard.semanticContent.subtitle ?? ""}
                    accentColor={activeTheme.tokens.colors.accent}
                  />
                </p>
              ) : (
                <textarea
                  rows={2}
                  value={activeCard.semanticContent.subtitle ?? ""}
                  onChange={(e) =>
                    commitCards(
                      updateCardContent(cards, activeCard.id, {
                        subtitle: e.target.value,
                      })
                    )
                  }
                  placeholder="Adiciona um subtítulo... (**negrito**, *itálico*, ==destaque==)"
                  className="mt-2 w-full resize-none bg-transparent text-base leading-relaxed focus:outline-none sm:text-lg"
                  style={{
                    color: activeTheme.tokens.colors.mutedText,
                    textAlign:
                      activeCard.layoutId === "hero-centered" ? "center" : "left",
                  }}
                />
              )}

              {activeCard.cardType !== "cover" &&
                (previewRichText ? (
                  activeCard.semanticContent.body && (
                    <div
                      className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed"
                      style={{ color: activeTheme.tokens.colors.text }}
                    >
                      <RichText
                        text={activeCard.semanticContent.body}
                        accentColor={activeTheme.tokens.colors.accent}
                      />
                    </div>
                  )
                ) : (
                  <div>
                    <textarea
                      rows={activeCard.semanticContent.body ? Math.max(4, Math.min(18, Math.ceil(activeCard.semanticContent.body.length / 85))) : 2}
                      value={activeCard.semanticContent.body ?? ""}
                      onChange={(e) =>
                        commitCards(
                          updateCardContent(cards, activeCard.id, {
                            body: e.target.value,
                          })
                        )
                      }
                      placeholder="Escreve o texto principal do capítulo ou slide (opcional)..."
                      className="mt-4 w-full resize-y rounded-lg border border-transparent bg-transparent p-1 text-[15px] leading-relaxed focus:border-neutral-400/40 focus:outline-none"
                      style={{ color: activeTheme.tokens.colors.text }}
                    />
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="text-[11px] font-medium"
                        style={{ color: activeTheme.tokens.colors.mutedText }}
                      >
                        {(
                          (activeCard.semanticContent.body ?? "")
                            .trim()
                            .split(/\s+/)
                            .filter(Boolean).length
                        ).toLocaleString("pt-PT")}{" "}
                        / 10 000 palavras
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={100}
                          max={2000}
                          step={100}
                          aria-label="Palavras a adicionar"
                          value={expandWords}
                          onChange={(e) =>
                            setExpandWords(
                              Math.min(2000, Math.max(100, Number(e.target.value) || 100))
                            )
                          }
                          disabled={expandingChapter}
                          className="w-20 rounded-lg border px-2 py-1 text-center text-[11px] font-semibold focus:outline-none disabled:opacity-50"
                          style={{
                            borderColor: "var(--accent-soft-border)",
                            backgroundColor: "var(--bg-elevated)",
                            color: "var(--fg)",
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => void handleExpandChapter()}
                          disabled={expandingChapter}
                          className="btn-press inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold disabled:opacity-50"
                          style={{
                            borderColor: "var(--accent-soft-border)",
                            backgroundColor: "var(--accent-soft)",
                            color: "var(--accent-soft-fg)",
                          }}
                        >
                          <Sparkles className="h-3 w-3" />
                          {expandingChapter
                            ? "A expandir..."
                            : `Expandir com IA (+${expandWords.toLocaleString("pt-PT")} pal.)`}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

              {typeof activeCard.styleOverrides?.imageUrl === "string" && (
                <div className="mt-4 overflow-hidden rounded-2xl border border-neutral-500/20 shadow-sm">
                  <img
                    src={activeCard.styleOverrides.imageUrl}
                    alt={activeCard.semanticContent.title ?? "Imagem do cartão"}
                    className={`w-full object-cover ${
                      activeCard.layoutId === "split-image-right"
                        ? "max-h-72"
                        : "max-h-60"
                    }`}
                  />
                  {typeof activeCard.styleOverrides?.imageCaption === "string" &&
                    activeCard.styleOverrides.imageCaption && (
                      <p
                        className="px-3 py-1.5 text-center text-[11px]"
                        style={{
                          backgroundColor: activeTheme.tokens.colors.surface,
                          color: activeTheme.tokens.colors.mutedText,
                        }}
                      >
                        {activeCard.styleOverrides.imageCaption}
                      </p>
                    )}
                </div>
              )}

              {activeCard.semanticContent.metrics &&
                activeCard.semanticContent.metrics.length > 0 && (
                  <>
                    <div className="mt-5 grid gap-3 sm:grid-cols-3">
                      {activeCard.semanticContent.metrics.map((m, mi) => (
                        <div
                          key={mi}
                          className="rounded-xl p-4"
                          style={{
                            backgroundColor: activeTheme.tokens.colors.surface,
                            borderTop: `3px solid ${activeTheme.tokens.colors.accent}`,
                          }}
                        >
                          <p
                            className="text-2xl font-extrabold"
                            style={{ color: activeTheme.tokens.colors.accent }}
                          >
                            {m.value}
                          </p>
                          <p className="mt-0.5 text-xs font-medium">{m.label}</p>
                          {m.delta && (
                            <p
                              className="mt-0.5 text-[11px]"
                              style={{ color: activeTheme.tokens.colors.mutedText }}
                            >
                              {m.delta}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                    <MetricsBarChart
                      metrics={activeCard.semanticContent.metrics}
                      theme={activeTheme}
                    />
                  </>
                )}

              <div
                className={`mt-5 grid gap-3 ${
                  activeCard.layoutId === "two-column-compare" ||
                  activeCard.layoutId === "split-image-right"
                    ? "sm:grid-cols-2"
                    : activeCard.layoutId === "synthesis-cards" ||
                        activeCard.layoutId === "horizontal-timeline"
                      ? "sm:grid-cols-3"
                      : "grid-cols-1"
                }`}
              >
                {(activeCard.semanticContent.bullets ?? []).map((bullet, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col gap-1.5 rounded-xl border border-neutral-500/15 p-3.5 shadow-sm transition hover:shadow-md"
                    style={{
                      backgroundColor: activeTheme.tokens.colors.surface,
                      borderTop:
                        activeCard.layoutId === "synthesis-cards" ||
                        activeCard.layoutId === "horizontal-timeline"
                          ? `3px solid ${activeTheme.tokens.colors.accent}`
                          : undefined,
                      borderLeft:
                        activeCard.layoutId !== "synthesis-cards" &&
                        activeCard.layoutId !== "horizontal-timeline"
                          ? `3px solid ${activeTheme.tokens.colors.accent}`
                          : undefined,
                    }}
                  >
                    {(activeCard.layoutId === "horizontal-timeline" ||
                      activeCard.layoutId === "synthesis-cards") && (
                      <span
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] font-bold text-white"
                        style={{ backgroundColor: activeTheme.tokens.colors.accent }}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    )}
                    <textarea
                      rows={2}
                      value={bullet}
                      onChange={(e) => {
                        const updatedBullets = [
                          ...(activeCard.semanticContent.bullets ?? []),
                        ];
                        updatedBullets[idx] = e.target.value;
                        commitCards(
                          updateCardContent(cards, activeCard.id, {
                            bullets: updatedBullets,
                          })
                        );
                      }}
                      className="w-full resize-none bg-transparent text-sm leading-snug focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => {
                    const nextBullets = [
                      ...(activeCard.semanticContent.bullets ?? []),
                      "Novo ponto",
                    ];
                    commitCards(
                      updateCardContent(cards, activeCard.id, {
                        bullets: nextBullets,
                      })
                    );
                  }}
                  className="text-xs font-medium opacity-70 hover:opacity-100"
                >
                  + Adicionar ponto
                </button>
              </div>
            </div>
          </div>
        </main>

        {/* Right Pane: Properties */}
        <aside
          className="hidden w-64 shrink-0 overflow-y-auto border-l p-4 lg:block"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "var(--bg-elevated)",
          }}
        >
          <div className="space-y-6">
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                <Sparkles className="h-3.5 w-3.5" />
                Assistente IA
              </h3>
              <form onSubmit={handleAgentSubmit} className="space-y-2">
                <textarea
                  rows={2}
                  value={agentInput}
                  onChange={(e) => setAgentInput(e.target.value)}
                  placeholder='Ex.: "Melhora apenas a capa", "Estilo luxo", "Reduz o texto"'
                  className="w-full resize-none rounded-lg border border-neutral-200 p-2 text-xs focus:border-neutral-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={agentLoading}
                  className="btn-press btn-brand w-full rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
                >
                  {agentLoading ? "A editar com IA..." : "Aplicar alteração"}
                </button>
                <button
                  type="button"
                  disabled={generatingNotes}
                  onClick={() => void handleGenerateNotes()}
                  className="btn-press w-full rounded-xl border px-3 py-1.5 text-[11px] font-medium disabled:opacity-60"
                  style={{
                    borderColor: "var(--accent-soft-border)",
                    backgroundColor: "var(--accent-soft)",
                    color: "var(--accent-soft-fg)",
                  }}
                >
                  {generatingNotes ? "A gerar guião..." : "Gerar guião / teleprompter IA"}
                </button>
              </form>
              {agentMessage && (
                <p className="mt-2 rounded-lg bg-neutral-50 px-2.5 py-2 text-[11px] text-neutral-700">
                  {agentMessage}
                </p>
              )}
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Imagem do cartão
              </h3>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-neutral-300 px-3 py-2 text-xs font-medium text-neutral-700 transition hover:border-neutral-500 hover:bg-neutral-50">
                <ImagePlus className="h-3.5 w-3.5" />
                Carregar imagem
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => void handleCardImageUpload(e)}
                  className="hidden"
                />
              </label>
              <input
                type="text"
                value={imagePrompt}
                onChange={(e) => setImagePrompt(e.target.value)}
                placeholder="Descreve a imagem (opcional)..."
                className="mt-1.5 w-full rounded-lg border bg-transparent px-2.5 py-1.5 text-[11px] focus:outline-none"
                style={{ borderColor: "var(--border)", color: "var(--fg)" }}
              />
              <div className="mt-1.5 grid grid-cols-3 gap-1">
                <button
                  type="button"
                  disabled={generatingVisual}
                  onClick={() => void handleGenerateVisual("photo")}
                  className="btn-press rounded-lg border px-1.5 py-1.5 text-[10px] font-semibold disabled:opacity-50"
                  style={{
                    borderColor: "var(--accent-soft-border)",
                    backgroundColor: "var(--accent-soft)",
                    color: "var(--accent-soft-fg)",
                  }}
                >
                  Foto IA
                </button>
                <button
                  type="button"
                  disabled={generatingVisual}
                  onClick={() => void handleGenerateVisual("illustration")}
                  className="btn-press rounded-lg border px-1.5 py-1.5 text-[10px] font-semibold disabled:opacity-50"
                  style={{
                    borderColor: "var(--border)",
                    backgroundColor: "var(--bg-elevated)",
                    color: "var(--fg)",
                  }}
                >
                  Ilustração
                </button>
                <button
                  type="button"
                  disabled={generatingVisual}
                  onClick={() => void handleGenerateVisual("svg")}
                  className="btn-press rounded-lg border px-1.5 py-1.5 text-[10px] font-semibold disabled:opacity-50"
                  style={{
                    borderColor: "var(--border)",
                    backgroundColor: "var(--bg-elevated)",
                    color: "var(--fg)",
                  }}
                >
                  Arte SVG
                </button>
              </div>
              {activeCard.cardType !== "cover" &&
                (previewRichText ? (
                  activeCard.semanticContent.body && (
                    <div
                      className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed"
                      style={{ color: activeTheme.tokens.colors.text }}
                    >
                      <RichText
                        text={activeCard.semanticContent.body}
                        accentColor={activeTheme.tokens.colors.accent}
                      />
                    </div>
                  )
                ) : (
                  <div>
                    <textarea
                      rows={activeCard.semanticContent.body ? Math.max(4, Math.min(18, Math.ceil(activeCard.semanticContent.body.length / 85))) : 2}
                      value={activeCard.semanticContent.body ?? ""}
                      onChange={(e) =>
                        commitCards(
                          updateCardContent(cards, activeCard.id, {
                            body: e.target.value,
                          })
                        )
                      }
                      placeholder="Escreve o texto principal do capítulo ou slide (opcional)..."
                      className="mt-4 w-full resize-y rounded-lg border border-transparent bg-transparent p-1 text-[15px] leading-relaxed focus:border-neutral-400/40 focus:outline-none"
                      style={{ color: activeTheme.tokens.colors.text }}
                    />
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="text-[11px] font-medium"
                        style={{ color: activeTheme.tokens.colors.mutedText }}
                      >
                        {(
                          (activeCard.semanticContent.body ?? "")
                            .trim()
                            .split(/\s+/)
                            .filter(Boolean).length
                        ).toLocaleString("pt-PT")}{" "}
                        / 10 000 palavras
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={100}
                          max={2000}
                          step={100}
                          aria-label="Palavras a adicionar"
                          value={expandWords}
                          onChange={(e) =>
                            setExpandWords(
                              Math.min(2000, Math.max(100, Number(e.target.value) || 100))
                            )
                          }
                          disabled={expandingChapter}
                          className="w-20 rounded-lg border px-2 py-1 text-center text-[11px] font-semibold focus:outline-none disabled:opacity-50"
                          style={{
                            borderColor: "var(--accent-soft-border)",
                            backgroundColor: "var(--bg-elevated)",
                            color: "var(--fg)",
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => void handleExpandChapter()}
                          disabled={expandingChapter}
                          className="btn-press inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold disabled:opacity-50"
                          style={{
                            borderColor: "var(--accent-soft-border)",
                            backgroundColor: "var(--accent-soft)",
                            color: "var(--accent-soft-fg)",
                          }}
                        >
                          <Sparkles className="h-3 w-3" />
                          {expandingChapter
                            ? "A expandir..."
                            : `Expandir com IA (+${expandWords.toLocaleString("pt-PT")} pal.)`}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

              {typeof activeCard.styleOverrides?.imageUrl === "string" && (
                <button
                  type="button"
                  onClick={handleRemoveCardImage}
                  className="mt-1.5 w-full rounded-lg px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50"
                >
                  Remover imagem
                </button>
              )}
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Outros formatos
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleExportHtml}
                  className="rounded-lg border border-neutral-200 px-2 py-1.5 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  HTML Deck
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportFormat("document")}
                  className="rounded-lg border border-neutral-200 px-2 py-1.5 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  A4 Doc
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportFormat("website")}
                  className="rounded-lg border border-neutral-200 px-2 py-1.5 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  Site
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportFormat("social")}
                  className="rounded-lg border border-neutral-200 px-2 py-1.5 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  Social HTML
                </button>
                <div className="col-span-2 mt-1 space-y-1.5">
                  <select
                    value={pngPreset}
                    onChange={(e) =>
                      setPngPreset(e.target.value as typeof pngPreset)
                    }
                    className="w-full rounded-lg border px-2 py-1.5 text-[11px] focus:outline-none"
                    style={{
                      borderColor: "var(--border)",
                      backgroundColor: "var(--bg-elevated)",
                      color: "var(--fg)",
                    }}
                    aria-label="Formato de exportação PNG"
                  >
                    <option value="slide-16x9">Slide 16:9 (1280×720)</option>
                    <option value="instagram-portrait">Instagram 4:5 (1080×1350)</option>
                    <option value="instagram-square">Quadrado 1:1 (1080×1080)</option>
                    <option value="instagram-story">Stories / Reels / TikTok 9:16</option>
                    <option value="linkedin-carousel">LinkedIn 4:5 (1080×1350)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleExportPng()}
                    className="btn-press w-full rounded-lg border px-2 py-1.5 text-[11px] font-semibold"
                    style={{
                      borderColor: "var(--accent-soft-border)",
                      backgroundColor: "var(--accent-soft)",
                      color: "var(--accent-soft-fg)",
                    }}
                  >
                    Exportar PNG
                  </button>
                </div>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Tema visual
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {SYSTEM_THEMES.map((t) => (
                  <button
                    key={t.slug}
                    type="button"
                    onClick={() => setThemeSlug(t.slug)}
                    className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs transition ${
                      themeSlug === t.slug
                        ? "border-neutral-900 bg-neutral-100 font-medium"
                        : "border-neutral-200 hover:border-neutral-400"
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: t.tokens.colors.accent }}
                    />
                    <span className="truncate">{t.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Layout do cartão
              </h3>
              <select
                value={activeCard.layoutId}
                onChange={(e) =>
                  commitCards(
                    switchCardLayout(cards, activeCard.id, e.target.value)
                  )
                }
                className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-xs focus:border-neutral-500 focus:outline-none"
              >
                {LAYOUT_CATALOG.map((layout) => (
                  <option key={layout.id} value={layout.id}>
                    {layout.label}
                  </option>
                ))}
              </select>
            </div>

            {advancedMode && (
              <>
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Tipo semântico
                  </h3>
                  <select
                    value={activeCard.cardType}
                    onChange={(e) => {
                      const next = cards.map((c) =>
                        c.id === activeCard.id
                          ? { ...c, cardType: e.target.value as CardType }
                          : c
                      );
                      commitCards(next);
                    }}
                    className="w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-xs focus:outline-none"
                  >
                    {CARD_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Notas do orador
                  </h3>
                  <textarea
                    rows={4}
                    value={activeCard.semanticContent.notes ?? ""}
                    onChange={(e) =>
                      commitCards(
                        updateCardContent(cards, activeCard.id, {
                          notes: e.target.value,
                        })
                      )
                    }
                    placeholder="Anotações privadas para a apresentação..."
                    className="w-full rounded-lg border border-neutral-200 p-2 text-xs focus:outline-none"
                  />
                </div>
              </>
            )}
          </div>
        </aside>
      </div>

      <EbookPowerTools
        open={powerToolsOpen}
        onClose={() => setPowerToolsOpen(false)}
        title={title}
        themeSlug={themeSlug}
        theme={activeTheme}
        cards={cards}
        activeCard={activeCard}
        onSelectCard={(idx) => setSelectedIndex(idx)}
        onUpdateCards={(next) => commitCards(next)}
        onLoadProject={(nextTitle, nextCards) => {
          setTitle(nextTitle);
          commitCards(nextCards);
          setSelectedIndex(0);
        }}
        onStatus={(msg) => setAgentMessage(msg)}
      />
    </div>
  );
}
