"use client";

import type { Card } from "@creative/core-schema";
import { ImagePlus, Loader2, Sparkles, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";

interface EbookImageManagerProps {
  cards: Card[];
  themeSlug: string;
  onUpdateCards: (next: Card[]) => void;
  onStatus: (msg: string) => void;
}

type VisualMode = "photo" | "illustration" | "svg";

export function EbookImageManager({
  cards,
  themeSlug,
  onUpdateCards,
  onStatus,
}: EbookImageManagerProps) {
  const [mode, setMode] = useState<VisualMode>("photo");
  const [busyCardId, setBusyCardId] = useState<string | null>(null);
  const [batchRunning, setBatchRunning] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const cancelRef = useRef(false);

  async function generateForCard(card: Card, workingList: Card[]): Promise<Card[]> {
    const res = await fetch("/api/v1/assets/generate-visual", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: card.semanticContent.title || "Capítulo",
        themeSlug,
        mode,
      }),
    });
    if (!res.ok) throw new Error("Falha ao gerar imagem.");
    const data = (await res.json()) as { imageUrl: string };
    return workingList.map((c) =>
      c.id === card.id
        ? {
            ...c,
            styleOverrides: { ...c.styleOverrides, imageUrl: data.imageUrl },
            updatedAt: new Date().toISOString(),
          }
        : c
    );
  }

  async function handleSingleGenerate(card: Card) {
    if (busyCardId || batchRunning) return;
    setBusyCardId(card.id);
    try {
      const next = await generateForCard(card, cards);
      onUpdateCards(next);
      onStatus(`Imagem atualizada em "${card.semanticContent.title || "Capítulo"}".`);
    } catch {
      onStatus("Não foi possível gerar imagem para este capítulo.");
    } finally {
      setBusyCardId(null);
    }
  }

  async function handleBatchGenerate() {
    if (batchRunning) return;
    const missing = cards.filter(
      (c) => typeof c.styleOverrides?.imageUrl !== "string" || !c.styleOverrides.imageUrl
    );
    if (missing.length === 0) {
      onStatus("Todos os capítulos já têm imagem!");
      return;
    }
    cancelRef.current = false;
    setBatchRunning(true);
    setProgress({ current: 0, total: missing.length });
    let working = [...cards];
    try {
      for (let i = 0; i < missing.length; i++) {
        if (cancelRef.current) break;
        const card = missing[i]!;
        setBusyCardId(card.id);
        setProgress({ current: i + 1, total: missing.length });
        try {
          working = await generateForCard(card, working);
          onUpdateCards(working);
        } catch {
          // continue to next card
        }
      }
      onStatus(
        cancelRef.current
          ? "Geração em lote interrompida."
          : `Concluído: ${missing.length} capítulo(s) ilustrados!`
      );
    } finally {
      setBusyCardId(null);
      setBatchRunning(false);
    }
  }

  function handleFileChange(cardId: string, file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? "");
      if (!dataUrl.startsWith("data:image/")) return;
      onUpdateCards(
        cards.map((c) =>
          c.id === cardId
            ? {
                ...c,
                styleOverrides: { ...c.styleOverrides, imageUrl: dataUrl },
                updatedAt: new Date().toISOString(),
              }
            : c
        )
      );
      onStatus("Imagem carregada para o capítulo.");
    };
    reader.readAsDataURL(file);
  }

  function handleRemoveImage(cardId: string) {
    onUpdateCards(
      cards.map((c) => {
        if (c.id !== cardId) return c;
        const nextOverrides = { ...(c.styleOverrides ?? {}) };
        delete nextOverrides.imageUrl;
        delete nextOverrides.imageCaption;
        return { ...c, styleOverrides: nextOverrides, updatedAt: new Date().toISOString() };
      })
    );
    onStatus("Imagem removida do capítulo.");
  }

  function handleCaptionChange(cardId: string, caption: string) {
    onUpdateCards(
      cards.map((c) =>
        c.id === cardId
          ? {
              ...c,
              styleOverrides: { ...c.styleOverrides, imageCaption: caption },
              updatedAt: new Date().toISOString(),
            }
          : c
      )
    );
  }

  const withImageCount = cards.filter(
    (c) => typeof c.styleOverrides?.imageUrl === "string" && c.styleOverrides.imageUrl
  ).length;

  return (
    <div className="space-y-4 text-xs">
      <div className="space-y-2 rounded-xl border p-3" style={{ borderColor: "var(--border)" }}>
        <div className="flex items-center justify-between">
          <span className="font-semibold">Estilo visual IA</span>
          <span className="text-[11px]" style={{ color: "var(--fg-muted)" }}>
            {withImageCount}/{cards.length} com imagem
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              ["photo", "Foto IA"],
              ["illustration", "Ilustração"],
              ["svg", "SVG local"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setMode(val)}
              className="rounded-lg border px-2 py-1.5 font-medium"
              style={{
                borderColor: mode === val ? "var(--accent)" : "var(--border)",
                backgroundColor: mode === val ? "var(--accent-soft)" : "transparent",
                color: mode === val ? "var(--accent-soft-fg)" : "var(--fg-muted)",
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {batchRunning ? (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                A ilustrar {progress.current}/{progress.total}...
              </span>
              <button
                type="button"
                onClick={() => {
                  cancelRef.current = true;
                }}
                className="rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white"
              >
                Parar
              </button>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-500/20">
              <div
                className="h-full transition-all"
                style={{
                  width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%`,
                  backgroundColor: "var(--accent)",
                }}
              />
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void handleBatchGenerate()}
            className="btn-brand inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-semibold"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Ilustrar todos os capítulos sem imagem
          </button>
        )}
      </div>

      <div className="space-y-2.5">
        {cards.map((card, idx) => {
          const imgUrl =
            typeof card.styleOverrides?.imageUrl === "string"
              ? card.styleOverrides.imageUrl
              : "";
          const caption =
            typeof card.styleOverrides?.imageCaption === "string"
              ? card.styleOverrides.imageCaption
              : "";
          const isBusy = busyCardId === card.id;

          return (
            <div
              key={card.id}
              className="rounded-xl border p-2.5"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--bg)" }}
            >
              <div className="flex gap-2.5">
                <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-neutral-500/20 bg-neutral-500/10">
                  {isBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin opacity-60" />
                  ) : imgUrl ? (
                    <img
                      src={imgUrl}
                      alt={card.semanticContent.title || `Capítulo ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImagePlus className="h-4 w-4 opacity-40" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {idx === 0 ? "Capa" : `Cap. ${idx}`} —{" "}
                    {card.semanticContent.title || "Sem título"}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    <button
                      type="button"
                      disabled={isBusy || batchRunning}
                      onClick={() => void handleSingleGenerate(card)}
                      className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium hover:opacity-80 disabled:opacity-50"
                      style={{ borderColor: "var(--border)" }}
                    >
                      <Sparkles className="h-3 w-3" />
                      {imgUrl ? "Regerar IA" : "Gerar IA"}
                    </button>
                    <label
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium hover:opacity-80"
                      style={{ borderColor: "var(--border)" }}
                    >
                      <Upload className="h-3 w-3" />
                      Carregar
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleFileChange(card.id, e.target.files?.[0])}
                      />
                    </label>
                    {imgUrl && (
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(card.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-2 py-1 text-[11px] font-medium text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {imgUrl && (
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => handleCaptionChange(card.id, e.target.value)}
                  placeholder="Legenda opcional para o PDF Editorial..."
                  className="mt-2 w-full rounded-lg border bg-transparent px-2 py-1 text-[11px] focus:outline-none"
                  style={{ borderColor: "var(--border)" }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
