"use client";

import type { Card } from "@creative/core-schema";
import { CheckSquare, Clock, Palette, Save, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import {
  DEFAULT_BRAND_KIT,
  loadBrandKit,
  saveBrandKit,
  type BrandKit,
} from "@/lib/brand-kit";

interface BrandKitPanelProps {
  onSaved: (kit: BrandKit) => void;
  onStatus: (msg: string) => void;
}

export function BrandKitPanel({ onSaved, onStatus }: BrandKitPanelProps) {
  const [kit, setKit] = useState<BrandKit>(DEFAULT_BRAND_KIT);

  useEffect(() => {
    setKit(loadBrandKit());
  }, []);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    saveBrandKit(kit);
    onSaved(kit);
    onStatus(`Brand Kit "${kit.brandName}" guardado e aplicado ao PDF Editorial!`);
  }

  function handleLogoUpload(file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? "");
      if (!dataUrl.startsWith("data:image/")) return;
      setKit((prev) => ({ ...prev, logoUrl: dataUrl }));
    };
    reader.readAsDataURL(file);
  }

  return (
    <form onSubmit={handleSave} className="space-y-3 text-xs">
      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
        <Palette className="h-3.5 w-3.5" /> Identidade Visual da Marca
      </div>

      <label className="block space-y-1">
        <span className="text-[11px] font-medium">Nome da marca</span>
        <input
          type="text"
          value={kit.brandName}
          onChange={(e) => setKit((p) => ({ ...p, brandName: e.target.value }))}
          className="w-full rounded-xl border bg-transparent px-3 py-2 text-xs focus:outline-none"
          style={{ borderColor: "var(--border)" }}
        />
      </label>

      <label className="block space-y-1">
        <span className="text-[11px] font-medium">Tagline / Assinatura</span>
        <input
          type="text"
          value={kit.tagline}
          onChange={(e) => setKit((p) => ({ ...p, tagline: e.target.value }))}
          className="w-full rounded-xl border bg-transparent px-3 py-2 text-xs focus:outline-none"
          style={{ borderColor: "var(--border)" }}
        />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="block space-y-1">
          <span className="text-[11px] font-medium">Cor principal</span>
          <div className="flex items-center gap-2 rounded-xl border px-2 py-1.5" style={{ borderColor: "var(--border)" }}>
            <input
              type="color"
              value={kit.primaryColor}
              onChange={(e) => setKit((p) => ({ ...p, primaryColor: e.target.value }))}
              className="h-6 w-7 cursor-pointer border-0 bg-transparent p-0"
            />
            <span className="font-mono text-[11px]">{kit.primaryColor}</span>
          </div>
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-medium">Cor de destaque</span>
          <div className="flex items-center gap-2 rounded-xl border px-2 py-1.5" style={{ borderColor: "var(--border)" }}>
            <input
              type="color"
              value={kit.accentColor}
              onChange={(e) => setKit((p) => ({ ...p, accentColor: e.target.value }))}
              className="h-6 w-7 cursor-pointer border-0 bg-transparent p-0"
            />
            <span className="font-mono text-[11px]">{kit.accentColor}</span>
          </div>
        </label>
      </div>

      <label className="block space-y-1">
        <span className="text-[11px] font-medium">Tipografia do PDF Editorial</span>
        <select
          value={kit.fontStyle}
          onChange={(e) =>
            setKit((p) => ({ ...p, fontStyle: e.target.value as BrandKit["fontStyle"] }))
          }
          className="w-full rounded-xl border px-3 py-2 text-xs"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--bg)" }}
        >
          <option value="modern">Moderna (Sans-serif)</option>
          <option value="editorial">Editorial (Georgia)</option>
          <option value="classic">Clássica (Palatino)</option>
        </select>
      </label>

      <div className="space-y-1.5">
        <span className="block text-[11px] font-medium">Logótipo</span>
        <div className="flex items-center gap-2">
          {kit.logoUrl && (
            <img
              src={kit.logoUrl}
              alt="Logo"
              className="h-10 w-16 rounded-lg border object-contain p-1"
              style={{ borderColor: "var(--border)" }}
            />
          )}
          <label
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium hover:opacity-80"
            style={{ borderColor: "var(--border)" }}
          >
            <Upload className="h-3.5 w-3.5" />
            {kit.logoUrl ? "Trocar logótipo" : "Carregar logótipo"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleLogoUpload(e.target.files?.[0])}
            />
          </label>
        </div>
      </div>

      <button
        type="submit"
        className="btn-brand inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 font-semibold"
      >
        <Save className="h-3.5 w-3.5" /> Guardar Brand Kit
      </button>
    </form>
  );
}

interface OutlinePanelProps {
  cards: Card[];
  activeCardId: string;
  onSelectCard: (index: number) => void;
}

export function OutlinePanel({
  cards,
  activeCardId,
  onSelectCard,
}: OutlinePanelProps) {
  const totalWords = cards.reduce((sum, c) => {
    const b = (c.semanticContent.body ?? "").trim();
    return sum + (b ? b.split(/\s+/).filter(Boolean).length : 0);
  }, 0);
  const readMinutes = Math.max(1, Math.ceil(totalWords / 200));

  return (
    <div className="space-y-3 text-xs">
      <div
        className="flex items-center justify-between rounded-xl border p-3"
        style={{ borderColor: "var(--border)", backgroundColor: "var(--bg)" }}
      >
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <CheckSquare className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
          {totalWords.toLocaleString("pt-PT")} palavras
        </span>
        <span className="inline-flex items-center gap-1 text-[11px]" style={{ color: "var(--fg-muted)" }}>
          <Clock className="h-3.5 w-3.5" /> ~{readMinutes} min leitura
        </span>
      </div>

      <div className="space-y-1.5">
        {cards.map((card, idx) => {
          const wc = (card.semanticContent.body ?? "").trim()
            ? (card.semanticContent.body ?? "").trim().split(/\s+/).filter(Boolean).length
            : 0;
          const isActive = card.id === activeCardId;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectCard(idx)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition hover:opacity-90"
              style={{
                borderColor: isActive ? "var(--accent)" : "var(--border)",
                backgroundColor: isActive ? "var(--accent-soft)" : "var(--bg)",
              }}
            >
              <div className="min-w-0">
                <p className="truncate font-semibold">
                  <span className="mr-1.5 font-mono text-[11px]" style={{ color: "var(--accent)" }}>
                    {idx === 0 ? "CAPA" : String(idx).padStart(2, "0")}
                  </span>
                  {card.semanticContent.title || "Sem título"}
                </p>
                {card.semanticContent.subtitle && (
                  <p className="truncate text-[11px]" style={{ color: "var(--fg-muted)" }}>
                    {card.semanticContent.subtitle}
                  </p>
                )}
              </div>
              <span className="shrink-0 font-mono text-[10px]" style={{ color: "var(--fg-muted)" }}>
                {wc} pal.
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
