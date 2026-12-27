"use client";

import type { Card } from "@creative/core-schema";
import type { getThemeBySlug } from "@creative/design-system";
import {
  BookOpen,
  Box,
  Download,
  History,
  Languages,
  Loader2,
  Rocket,
  RotateCcw,
  Save,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BrandKitPanel, OutlinePanel } from "@/components/ebook-brand-outline";
import { EbookImageManager } from "@/components/ebook-image-manager";
import { EbookMockupModal } from "@/components/ebook-mockup-modal";
import { loadBrandKit, type BrandKit } from "@/lib/brand-kit";
import { buildEditorialPdfHtml, buildEpubBlob } from "@/lib/ebook-export";

const VERSIONS_KEY = "creative.studio.versions.v1";

interface VersionSnapshot {
  id: string;
  label: string;
  createdAt: string;
  totalWords: number;
  title: string;
  themeSlug: string;
  cards: Card[];
}

interface EbookPowerToolsProps {
  open: boolean;
  onClose: () => void;
  title: string;
  themeSlug: string;
  theme: ReturnType<typeof getThemeBySlug>;
  cards: Card[];
  activeCard: Card;
  onSelectCard?: (index: number) => void;
  onUpdateCards: (next: Card[]) => void;
  onLoadProject: (nextTitle: string, nextCards: Card[]) => void;
  onStatus: (msg: string) => void;
}

function countWordsInCards(cards: Card[]): number {
  return cards.reduce((sum, c) => {
    const b = (c.semanticContent.body ?? "").trim();
    return sum + (b ? b.split(/\s+/).filter(Boolean).length : 0);
  }, 0);
}

export function EbookPowerTools({
  open,
  onClose,
  title,
  themeSlug,
  theme,
  cards,
  activeCard,
  onSelectCard,
  onUpdateCards,
  onLoadProject,
  onStatus,
}: EbookPowerToolsProps) {
  const [mockupOpen, setMockupOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<"tools" | "images" | "outline" | "brand">("tools");
  const [brandKit, setBrandKit] = useState<BrandKit | undefined>(undefined);
  const [workbookLoading, setWorkbookLoading] = useState(false);
  const [targetWords, setTargetWords] = useState(2000);
  const [autoExpanding, setAutoExpanding] = useState(false);
  const [autoProgress, setAutoProgress] = useState({ current: 0, total: 0, label: "" });
  const cancelRef = useRef(false);

  const [rewriting, setRewriting] = useState(false);
  const [translateLang, setTranslateLang] = useState<"EN" | "ES" | "FR" | "PT">("EN");

  const [versions, setVersions] = useState<VersionSnapshot[]>([]);
  const [funnelLoading, setFunnelLoading] = useState(false);
  const [funnelResult, setFunnelResult] = useState<{
    landingCards: Card[];
    carouselCards: Card[];
    provider: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    try {
      setBrandKit(loadBrandKit());
      const raw = window.localStorage.getItem(VERSIONS_KEY);
      if (raw) setVersions(JSON.parse(raw) as VersionSnapshot[]);
    } catch {
      // ignore
    }
  }, [open]);

  if (!open) return null;

  function saveSnapshot(label: string) {
    const snap: VersionSnapshot = {
      id: `${Date.now()}`,
      label,
      createdAt: new Date().toISOString(),
      totalWords: countWordsInCards(cards),
      title,
      themeSlug,
      cards,
    };
    const next = [snap, ...versions].slice(0, 15);
    setVersions(next);
    try {
      window.localStorage.setItem(VERSIONS_KEY, JSON.stringify(next));
      onStatus(`Versão guardada: "${label}" (${snap.totalWords} palavras).`);
    } catch {
      onStatus("Limite de armazenamento local atingido para versões.");
    }
  }

  function handleEditorialPdf() {
    const html = buildEditorialPdfHtml(title, themeSlug, cards, brandKit);
    const win = window.open("", "_blank");
    if (!win) {
      onStatus("O navegador bloqueou a janela de impressão. Permite pop-ups.");
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    onStatus("PDF Editorial aberto — clica em 'Guardar como PDF'.");
  }

  function handleDownloadEpub() {
    const blob = buildEpubBlob(title, cards);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title || "ebook").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.epub`;
    a.click();
    URL.revokeObjectURL(url);
    onStatus("Ficheiro EPUB descarregado com sucesso.");
  }

  async function handleAutoExpandAll() {
    if (autoExpanding) return;
    saveSnapshot("Antes da auto-expansão");
    cancelRef.current = false;
    setAutoExpanding(true);
    const chapterIndexes = cards
      .map((c, idx) => (c.cardType !== "cover" ? idx : -1))
      .filter((i) => i >= 0);

    let working = [...cards];
    setAutoProgress({ current: 0, total: chapterIndexes.length, label: "A preparar..." });

    try {
      for (let i = 0; i < chapterIndexes.length; i++) {
        if (cancelRef.current) break;
        const ci = chapterIndexes[i]!;
        const card = working[ci]!;
        let body = card.semanticContent.body ?? "";
        let wc = body.trim() ? body.trim().split(/\s+/).filter(Boolean).length : 0;
        let safetyRounds = 0;

        setAutoProgress({
          current: i + 1,
          total: chapterIndexes.length,
          label: `${card.semanticContent.title || `Capítulo ${i + 1}`} (${wc}/${targetWords} palavras)`,
        });

        while (wc < targetWords && safetyRounds < 10 && !cancelRef.current) {
          safetyRounds += 1;
          const wordsToAdd = Math.min(1000, Math.max(300, targetWords - wc));
          const res = await fetch("/api/v1/studio/expand-chapter", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: card.semanticContent.title || `Capítulo ${i + 1}`,
              subtitle: card.semanticContent.subtitle,
              existingBody: body,
              bullets: card.semanticContent.bullets,
              wordsToAdd,
            }),
          });
          if (!res.ok) break;
          const data = (await res.json()) as { addedText?: string; appendedWords?: number };
          if (!data.addedText) break;
          body = body.trim() ? `${body.trim()}\n\n${data.addedText}` : data.addedText;
          wc = body.trim().split(/\s+/).filter(Boolean).length;
          working = working.map((item, idx) =>
            idx === ci
              ? {
                  ...item,
                  semanticContent: { ...item.semanticContent, body },
                  updatedAt: new Date().toISOString(),
                }
              : item
          );
          onUpdateCards(working);
          setAutoProgress({
            current: i + 1,
            total: chapterIndexes.length,
            label: `${card.semanticContent.title || `Capítulo ${i + 1}`} (${wc}/${targetWords} palavras)`,
          });
        }
      }
      onStatus(
        cancelRef.current
          ? "Auto-expansão interrompida — o progresso foi guardado."
          : `Auto-expansão concluída! Total: ${countWordsInCards(working).toLocaleString("pt-PT")} palavras.`
      );
    } finally {
      setAutoExpanding(false);
    }
  }

  async function handleGenerateWorkbook(kind: "checklist" | "quiz" | "both") {
    if (workbookLoading) return;
    setWorkbookLoading(true);
    try {
      const res = await fetch("/api/v1/studio/generate-workbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: activeCard.semanticContent.title || title,
          subtitle: activeCard.semanticContent.subtitle,
          body: activeCard.semanticContent.body ?? "",
          bullets: activeCard.semanticContent.bullets,
          kind,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.content) {
        throw new Error(data.message ?? "Erro ao gerar exercícios.");
      }
      saveSnapshot("Antes de exercícios/quiz");
      const currentBody = activeCard.semanticContent.body ?? "";
      const nextBody = currentBody.trim()
        ? `${currentBody.trim()}\n\n---\n${data.content}`
        : data.content;
      onUpdateCards(
        cards.map((c) =>
          c.id === activeCard.id
            ? {
                ...c,
                semanticContent: { ...c.semanticContent, body: nextBody },
                updatedAt: new Date().toISOString(),
              }
            : c
        )
      );
      onStatus(`Exercícios/checklist adicionados ao capítulo via ${data.provider}.`);
    } catch (err) {
      onStatus(err instanceof Error ? err.message : "Erro ao gerar workbook.");
    } finally {
      setWorkbookLoading(false);
    }
  }

  async function handleRewrite(
    mode: "grammar" | "persuasive" | "simple" | "bullets" | "translate"
  ) {
    if (rewriting) return;
    const body = activeCard.semanticContent.body ?? "";
    if (!body.trim()) {
      onStatus("Seleciona um capítulo com texto antes de usar a revisão editorial.");
      return;
    }
    setRewriting(true);
    try {
      const res = await fetch("/api/v1/studio/rewrite-chapter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          targetLang: mode === "translate" ? translateLang : undefined,
          title: activeCard.semanticContent.title || title,
          body,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? "Erro na revisão editorial.");
      saveSnapshot(`Antes de ${mode}`);
      const next = cards.map((c) =>
        c.id === activeCard.id
          ? {
              ...c,
              semanticContent:
                mode === "bullets" && Array.isArray(data.bullets)
                  ? { ...c.semanticContent, bullets: data.bullets }
                  : { ...c.semanticContent, body: data.text },
              updatedAt: new Date().toISOString(),
            }
          : c
      );
      onUpdateCards(next);
      onStatus(`Capítulo atualizado (${mode}) via ${data.provider}.`);
    } catch (err) {
      onStatus(err instanceof Error ? err.message : "Falha na revisão editorial.");
    } finally {
      setRewriting(false);
    }
  }

  async function handleGenerateFunnel() {
    if (funnelLoading) return;
    setFunnelLoading(true);
    try {
      const chapters = cards
        .filter((c) => c.cardType !== "cover")
        .map((c) => ({
          title: c.semanticContent.title || "Capítulo",
          subtitle: c.semanticContent.subtitle,
          summary: (c.semanticContent.body ?? "").slice(0, 320),
        }));
      const res = await fetch("/api/v1/studio/generate-funnel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, themeSlug, chapters }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? "Erro ao gerar funil.");
      setFunnelResult(data);
      onStatus("Landing Page + Carrossel de 7 slides gerados!");
    } catch (err) {
      onStatus(err instanceof Error ? err.message : "Erro ao gerar funil.");
    } finally {
      setFunnelLoading(false);
    }
  }

  return (
    <>
      <div className="fixed inset-0 z-40 flex justify-end bg-black/50 backdrop-blur-xs">
        <div
          className="flex h-full w-full max-w-md flex-col border-l shadow-2xl"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "var(--bg-elevated)",
            color: "var(--fg)",
          }}
        >
          <div className="flex items-center justify-between border-b px-5 py-4" style={{ borderColor: "var(--border)" }}>
            <div>
              <h2 className="text-sm font-bold">Ferramentas E-book Pro</h2>
              <p className="text-[11px]" style={{ color: "var(--fg-muted)" }}>
                {countWordsInCards(cards).toLocaleString("pt-PT")} palavras totais · {cards.length} secções
              </p>
            </div>
            <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-neutral-500/15">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1 border-b px-4 py-2 text-xs" style={{ borderColor: "var(--border)" }}>
            {(
              [
                ["tools", "Ferramentas"],
                ["images", `Imagens (${cards.filter((c) => typeof c.styleOverrides?.imageUrl === "string" && c.styleOverrides.imageUrl).length}/${cards.length})`],
                ["outline", "Sumário"],
                ["brand", "Marca"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setDrawerTab(key)}
                className="rounded-lg px-2.5 py-1.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: drawerTab === key ? "var(--accent-soft)" : "transparent",
                  color: drawerTab === key ? "var(--accent-soft-fg)" : "var(--fg-muted)",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
            {drawerTab === "images" ? (
              <EbookImageManager
                cards={cards}
                themeSlug={themeSlug}
                onUpdateCards={onUpdateCards}
                onStatus={onStatus}
              />
            ) : drawerTab === "outline" ? (
              <OutlinePanel
                cards={cards}
                activeCardId={activeCard.id}
                onSelectCard={(idx) => {
                  onSelectCard?.(idx);
                  onClose();
                }}
              />
            ) : drawerTab === "brand" ? (
              <BrandKitPanel
                onSaved={(k) => setBrandKit(k)}
                onStatus={onStatus}
              />
            ) : (
            <>
            {/* 1. PDF Editorial, EPUB & 3D Mockup */}
            <section className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
                <BookOpen className="h-3.5 w-3.5" /> Exportação Editorial & Mockup
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleEditorialPdf}
                  className="btn-brand inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-semibold"
                >
                  <Download className="h-3.5 w-3.5" /> PDF Editorial
                </button>
                <button
                  type="button"
                  onClick={handleDownloadEpub}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 font-semibold hover:opacity-80"
                  style={{ borderColor: "var(--border)" }}
                >
                  <BookOpen className="h-3.5 w-3.5" /> EPUB Kindle
                </button>
              </div>
              <button
                type="button"
                onClick={() => setMockupOpen(true)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 font-semibold hover:opacity-80"
                style={{ borderColor: "var(--accent-soft-border)", backgroundColor: "var(--accent-soft)", color: "var(--accent-soft-fg)" }}
              >
                <Box className="h-3.5 w-3.5" /> Gerar Mockup 3D da Capa (PNG)
              </button>
            </section>

            {/* 2. Auto-Expandir Todos os Capítulos */}
            <section className="space-y-2 border-t pt-4" style={{ borderColor: "var(--border)" }}>
              <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
                <Sparkles className="h-3.5 w-3.5" /> Auto-Expandir Livro Completo
              </h3>
              <div className="flex gap-2">
                <select
                  value={targetWords}
                  onChange={(e) => setTargetWords(Number(e.target.value))}
                  disabled={autoExpanding}
                  className="flex-1 rounded-xl border px-2.5 py-2 font-medium"
                  style={{ borderColor: "var(--border)", backgroundColor: "var(--bg)" }}
                >
                  {[1000, 2000, 5000, 10000].map((w) => (
                    <option key={w} value={w}>
                      Meta: {w.toLocaleString("pt-PT")} pal./cap.
                    </option>
                  ))}
                </select>
                {autoExpanding ? (
                  <button
                    type="button"
                    onClick={() => {
                      cancelRef.current = true;
                    }}
                    className="rounded-xl bg-red-600 px-3 py-2 font-semibold text-white"
                  >
                    Parar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleAutoExpandAll()}
                    className="btn-brand rounded-xl px-3 py-2 font-semibold"
                  >
                    Expandir Todos
                  </button>
                )}
              </div>
              {autoExpanding && (
                <div className="rounded-xl border p-2.5" style={{ borderColor: "var(--border)" }}>
                  <div className="flex items-center gap-2 font-medium">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>
                      {autoProgress.current}/{autoProgress.total} — {autoProgress.label}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-500/20">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${autoProgress.total ? (autoProgress.current / autoProgress.total) * 100 : 0}%`,
                        backgroundColor: "var(--accent)",
                      }}
                    />
                  </div>
                </div>
              )}
            </section>

            {/* 3. Revisão Editorial & Tom de Voz */}
            <section className="space-y-2 border-t pt-4" style={{ borderColor: "var(--border)" }}>
              <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
                <Wand2 className="h-3.5 w-3.5" /> Revisão Editorial (capítulo ativo)
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button disabled={rewriting} onClick={() => void handleRewrite("grammar")} className="rounded-xl border px-2.5 py-2 font-medium hover:opacity-80 disabled:opacity-50" style={{ borderColor: "var(--border)" }}>
                  Corrigir gramática
                </button>
                <button disabled={rewriting} onClick={() => void handleRewrite("persuasive")} className="rounded-xl border px-2.5 py-2 font-medium hover:opacity-80 disabled:opacity-50" style={{ borderColor: "var(--border)" }}>
                  Mais persuasivo
                </button>
                <button disabled={rewriting} onClick={() => void handleRewrite("simple")} className="rounded-xl border px-2.5 py-2 font-medium hover:opacity-80 disabled:opacity-50" style={{ borderColor: "var(--border)" }}>
                  Mais simples
                </button>
                <button disabled={rewriting} onClick={() => void handleRewrite("bullets")} className="rounded-xl border px-2.5 py-2 font-medium hover:opacity-80 disabled:opacity-50" style={{ borderColor: "var(--border)" }}>
                  Resumir em bullets
                </button>
              </div>
              <div className="flex gap-2">
                <select
                  value={translateLang}
                  onChange={(e) => setTranslateLang(e.target.value as "EN" | "ES" | "FR" | "PT")}
                  className="flex-1 rounded-xl border px-2.5 py-2 font-medium"
                  style={{ borderColor: "var(--border)", backgroundColor: "var(--bg)" }}
                >
                  <option value="EN">Inglês (EN)</option>
                  <option value="ES">Espanhol (ES)</option>
                  <option value="FR">Francês (FR)</option>
                  <option value="PT">Português (PT)</option>
                </select>
                <button
                  disabled={rewriting}
                  onClick={() => void handleRewrite("translate")}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-semibold hover:opacity-80 disabled:opacity-50"
                  style={{ borderColor: "var(--border)" }}
                >
                  <Languages className="h-3.5 w-3.5" /> Traduzir
                </button>
              </div>
            </section>

            {/* 3b. Quiz & Exercícios Práticos (Workbook) */}
            <section className="space-y-2 border-t pt-4" style={{ borderColor: "var(--border)" }}>
              <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
                <Sparkles className="h-3.5 w-3.5" /> Quiz & Exercícios (Workbook)
              </h3>
              <div className="grid grid-cols-3 gap-1.5">
                <button disabled={workbookLoading} onClick={() => void handleGenerateWorkbook("checklist")} className="rounded-xl border px-2 py-2 text-[11px] font-medium hover:opacity-80 disabled:opacity-50" style={{ borderColor: "var(--border)" }}>
                  Checklist
                </button>
                <button disabled={workbookLoading} onClick={() => void handleGenerateWorkbook("quiz")} className="rounded-xl border px-2 py-2 text-[11px] font-medium hover:opacity-80 disabled:opacity-50" style={{ borderColor: "var(--border)" }}>
                  Quiz A/B/C
                </button>
                <button disabled={workbookLoading} onClick={() => void handleGenerateWorkbook("both")} className="rounded-xl border px-2 py-2 text-[11px] font-semibold hover:opacity-80 disabled:opacity-50" style={{ borderColor: "var(--accent-soft-border)", backgroundColor: "var(--accent-soft)", color: "var(--accent-soft-fg)" }}>
                  Ambos
                </button>
              </div>
            </section>

            {/* 4. Funil em 1 Clique (Landing Page + Carrossel) */}
            <section className="space-y-2 border-t pt-4" style={{ borderColor: "var(--border)" }}>
              <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
                <Rocket className="h-3.5 w-3.5" /> Série / Página de Vendas (1 clique)
              </h3>
              <button
                type="button"
                disabled={funnelLoading}
                onClick={() => void handleGenerateFunnel()}
                className="btn-brand inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-semibold disabled:opacity-50"
              >
                {funnelLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Rocket className="h-3.5 w-3.5" />}
                {funnelLoading ? "A gerar Landing + Carrossel..." : "Gerar Landing Page + Carrossel (7 slides)"}
              </button>
              {funnelResult && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      saveSnapshot("E-book original (antes do funil)");
                      onLoadProject(`${title} — Página de Vendas`, funnelResult.landingCards);
                      onClose();
                    }}
                    className="rounded-xl border px-2.5 py-2 font-semibold"
                    style={{ borderColor: "var(--accent)", color: "var(--accent-soft-fg)" }}
                  >
                    Abrir Landing
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      saveSnapshot("E-book original (antes do funil)");
                      onLoadProject(`${title} — Carrossel`, funnelResult.carouselCards);
                      onClose();
                    }}
                    className="rounded-xl border px-2.5 py-2 font-semibold"
                    style={{ borderColor: "var(--accent)", color: "var(--accent-soft-fg)" }}
                  >
                    Abrir Carrossel
                  </button>
                </div>
              )}
            </section>

            {/* 5. Histórico de Versões */}
            <section className="space-y-2 border-t pt-4" style={{ borderColor: "var(--border)" }}>
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
                  <History className="h-3.5 w-3.5" /> Histórico de Versões
                </h3>
                <button
                  type="button"
                  onClick={() => saveSnapshot(`Snapshot manual (${new Date().toLocaleTimeString("pt-PT")})`)}
                  className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold"
                  style={{ borderColor: "var(--border)" }}
                >
                  <Save className="h-3 w-3" /> Guardar
                </button>
              </div>
              {versions.length === 0 ? (
                <p className="text-[11px]" style={{ color: "var(--fg-muted)" }}>
                  Ainda sem snapshots guardados.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {versions.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2"
                      style={{ borderColor: "var(--border)" }}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{v.label}</p>
                        <p className="text-[10px]" style={{ color: "var(--fg-muted)" }}>
                          {new Date(v.createdAt).toLocaleString("pt-PT")} · {v.totalWords} pal.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onLoadProject(v.title, v.cards);
                          onStatus(`Versão restaurada: "${v.label}".`);
                        }}
                        className="shrink-0 inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold"
                        style={{ borderColor: "var(--border)" }}
                      >
                        <RotateCcw className="h-3 w-3" /> Restaurar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
            </>
            )}
          </div>
        </div>
      </div>

      <EbookMockupModal
        open={mockupOpen}
        onClose={() => setMockupOpen(false)}
        title={title}
        subtitle={cards[0]?.semanticContent.subtitle}
        theme={theme}
      />
    </>
  );
}
