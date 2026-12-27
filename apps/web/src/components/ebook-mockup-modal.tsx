"use client";

import type { getThemeBySlug } from "@creative/design-system";
import { Download, X } from "lucide-react";
import { useState } from "react";

interface EbookMockupModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  theme: ReturnType<typeof getThemeBySlug>;
}

export function EbookMockupModal({
  open,
  onClose,
  title,
  subtitle,
  theme,
}: EbookMockupModalProps) {
  const [style, setStyle] = useState<"book" | "tablet">("book");
  if (!open) return null;

  const accent = theme.tokens.colors.accent;
  const bg = theme.tokens.colors.background;
  const fg = theme.tokens.colors.text;
  const surface = theme.tokens.colors.surface;

  function handleDownloadPng() {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 900;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Studio backdrop
    const grad = ctx.createLinearGradient(0, 0, 1200, 900);
    grad.addColorStop(0, surface);
    grad.addColorStop(1, "#0b1220");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 900);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.ellipse(600, 775, style === "book" ? 240 : 280, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Spine (book mode)
    if (style === "book") {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(390, 145);
      ctx.lineTo(430, 125);
      ctx.lineTo(430, 745);
      ctx.lineTo(390, 765);
      ctx.closePath();
      ctx.fill();
    }

    // Cover rectangle
    const x = style === "book" ? 430 : 340;
    const y = 125;
    const w = style === "book" ? 400 : 520;
    const h = 620;
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = style === "tablet" ? 16 : 6;
    ctx.strokeRect(x, y, w, h);

    // Accent badge
    ctx.fillStyle = accent;
    ctx.fillRect(x + 40, y + 60, 110, 8);

    ctx.fillStyle = accent;
    ctx.font = "bold 20px system-ui, sans-serif";
    ctx.fillText("E-BOOK CREATIVE", x + 40, y + 106);

    // Wrapped title
    ctx.fillStyle = fg;
    ctx.font = "bold 38px system-ui, sans-serif";
    const words = (title || "O Teu E-book").split(/\s+/);
    let line = "";
    let ly = y + 190;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > w - 80 && line) {
        ctx.fillText(line, x + 40, ly);
        line = word;
        ly += 48;
        if (ly > y + 430) break;
      } else {
        line = test;
      }
    }
    if (line && ly <= y + 430) ctx.fillText(line, x + 40, ly);

    // Subtitle
    if (subtitle) {
      ctx.fillStyle = theme.tokens.colors.mutedText;
      ctx.font = "20px system-ui, sans-serif";
      ctx.fillText(subtitle.slice(0, 44), x + 40, y + h - 72);
    }

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `${(title || "ebook").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-mockup.png`;
    a.click();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div
        className="relative w-full max-w-2xl rounded-2xl border p-6 shadow-2xl"
        style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-elevated)", color: "var(--fg)" }}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Mockup 3D da Capa</h2>
            <p className="text-xs" style={{ color: "var(--fg-muted)" }}>
              Pronto para páginas de vendas, WhatsApp ou redes sociais.
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-neutral-500/15">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setStyle("book")}
            className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
            style={{
              borderColor: style === "book" ? "var(--accent)" : "var(--border)",
              backgroundColor: style === "book" ? "var(--accent-soft)" : "transparent",
              color: style === "book" ? "var(--accent-soft-fg)" : "var(--fg-muted)",
            }}
          >
            Livro 3D
          </button>
          <button
            type="button"
            onClick={() => setStyle("tablet")}
            className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
            style={{
              borderColor: style === "tablet" ? "var(--accent)" : "var(--border)",
              backgroundColor: style === "tablet" ? "var(--accent-soft)" : "transparent",
              color: style === "tablet" ? "var(--accent-soft-fg)" : "var(--fg-muted)",
            }}
          >
            Tablet
          </button>
        </div>

        <div
          className="mt-5 flex min-h-[340px] items-center justify-center overflow-hidden rounded-xl p-8"
          style={{
            background: `linear-gradient(145deg, ${surface}, #0b1220)`,
            perspective: "1100px",
          }}
        >
          <div
            className="relative flex flex-col justify-between p-6 shadow-2xl transition-transform duration-300"
            style={{
              width: style === "book" ? 210 : 280,
              height: style === "book" ? 290 : 260,
              backgroundColor: bg,
              color: fg,
              borderLeft: style === "book" ? `18px solid ${accent}` : `10px solid #1f2937`,
              border: style === "tablet" ? `10px solid #111827` : undefined,
              borderRadius: style === "tablet" ? 18 : 6,
              transform: style === "book" ? "rotateY(-22deg) rotateX(6deg)" : "rotateY(-10deg) rotateX(4deg)",
            }}
          >
            <div>
              <div className="mb-3 h-1.5 w-12 rounded" style={{ backgroundColor: accent }} />
              <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: accent }}>
                E-book CREATIVE
              </p>
              <h3 className="mt-3 text-lg font-extrabold leading-tight">{title}</h3>
            </div>
            {subtitle && (
              <p className="line-clamp-2 text-[11px]" style={{ color: theme.tokens.colors.mutedText }}>
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border px-4 py-2 text-xs font-medium"
            style={{ borderColor: "var(--border)" }}
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Descarregar Mockup PNG
          </button>
        </div>
      </div>
    </div>
  );
}
