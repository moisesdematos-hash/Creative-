"use client";

import type { Card } from "@creative/core-schema";
import { getThemeBySlug } from "@creative/design-system";
import { Check, Copy, Eye, Share2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CoverBackdrop, MetricsBarChart } from "@/components/card-visuals";

interface PublicPublication {
  slug: string;
  title: string;
  themeSlug: string;
  cards: Card[];
  viewCount: number;
  createdAt: string;
}

export default function PublicDeckPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const [pub, setPub] = useState<PublicPublication | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  function handleCopyLink() {
    if (typeof window === "undefined") return;
    void navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleDuplicateToStudio() {
    if (!pub) return;
    window.localStorage.setItem(
      "creative.studio.draft.v1",
      JSON.stringify({
        title: `${pub.title} (Cópia)`,
        themeSlug: pub.themeSlug,
        cards: pub.cards,
      })
    );
    router.push("/studio");
  }

  const shareUrl =
    typeof window !== "undefined" ? encodeURIComponent(window.location.href) : "";
  const shareText = pub
    ? encodeURIComponent(`Vê "${pub.title}" criado no CREATIVE: `)
    : "";

  useEffect(() => {
    const slug = params?.slug;
    if (!slug) return;
    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "";
    fetch(`${apiBase}/api/v1/public/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!res.ok) {
          setNotFound(true);
          return;
        }
        const data = (await res.json()) as { publication: PublicPublication };
        setPub(data.publication);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [params?.slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ backgroundColor: "var(--bg)", color: "var(--fg-muted)" }}>
        A carregar publicação...
      </div>
    );
  }

  if (notFound || !pub) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center" style={{ backgroundColor: "var(--bg)", color: "var(--fg)" }}>
        <h1 className="text-2xl font-bold">Publicação não encontrada ou revogada</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--fg-muted)" }}>
          Este link pode ter sido revogado pelo autor ou expirado.
        </p>
        <Link href="/landing" className="btn-brand mt-6 rounded-xl px-5 py-2.5 text-sm font-semibold">
          Conhecer o CREATIVE
        </Link>
      </div>
    );
  }

  const theme = getThemeBySlug(pub.themeSlug);

  return (
    <div
      className="min-h-screen px-4 py-8 sm:px-8"
      style={{
        backgroundColor: theme.tokens.colors.surface,
        color: theme.tokens.colors.text,
      }}
    >
      <header className="mx-auto mb-8 flex max-w-5xl flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold tracking-tight">{pub.title}</h1>
          <p className="flex items-center gap-1.5 text-xs" style={{ color: theme.tokens.colors.mutedText }}>
            <Eye className="h-3.5 w-3.5" />
            {pub.viewCount} visualizações · Tema {theme.name}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition hover:opacity-80"
            style={{
              borderColor: "rgba(148,163,184,0.35)",
              backgroundColor: theme.tokens.colors.background,
            }}
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copiado!" : "Copiar link"}
          </button>
          <a
            href={`https://wa.me/?text=${shareText}${shareUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition hover:opacity-80"
            style={{
              borderColor: "rgba(148,163,184,0.35)",
              backgroundColor: theme.tokens.colors.background,
            }}
          >
            <Share2 className="h-3.5 w-3.5" />
            WhatsApp
          </a>
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition hover:opacity-80"
            style={{
              borderColor: "rgba(148,163,184,0.35)",
              backgroundColor: theme.tokens.colors.background,
            }}
          >
            LinkedIn
          </a>
          <button
            type="button"
            onClick={handleDuplicateToStudio}
            className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Duplicar no meu Studio
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6">
        {pub.cards.map((card, i) => {
          const isCover = card.layoutId === "hero-centered" || card.cardType === "cover";
          const isTimeline = card.layoutId === "horizontal-timeline";
          const isGrid = card.layoutId === "synthesis-cards";
          const isSplit =
            !isCover &&
            card.layoutId === "split-image-right" &&
            typeof card.styleOverrides?.imageUrl === "string";
          const imgCaption =
            typeof card.styleOverrides?.imageCaption === "string"
              ? card.styleOverrides.imageCaption
              : "";
          return (
            <section
              key={card.id}
              className="relative overflow-hidden rounded-3xl border p-8 shadow-sm sm:p-14"
              style={{
                backgroundColor: theme.tokens.colors.background,
                borderColor: "rgba(148,163,184,0.22)",
              }}
            >
              {isCover && <CoverBackdrop theme={theme} />}

              <span
                className="absolute right-6 top-5 font-mono text-xs opacity-60"
                style={{ color: theme.tokens.colors.mutedText }}
              >
                {i + 1} / {pub.cards.length}
              </span>

              <div className={isSplit ? "relative grid items-center gap-8 md:grid-cols-2" : "relative"}>
                <div>
                  <h2
                    className={`text-3xl font-bold tracking-tight sm:text-4xl ${isCover ? "text-center" : ""}`}
                  >
                    {card.semanticContent.title}
                  </h2>

                  {card.semanticContent.subtitle && (
                    <p
                      className={`mt-3 text-lg ${isCover ? "mx-auto max-w-2xl text-center" : ""}`}
                      style={{ color: theme.tokens.colors.mutedText }}
                    >
                      {card.semanticContent.subtitle}
                    </p>
                  )}

                  {card.semanticContent.body && (
                    <p
                      className="mt-5 whitespace-pre-wrap text-base leading-relaxed"
                      style={{ color: theme.tokens.colors.text }}
                    >
                      {card.semanticContent.body}
                    </p>
                  )}
                </div>

                {isSplit && (
                  <figure className="overflow-hidden rounded-2xl border border-neutral-500/15 shadow-md">
                    <img
                      src={card.styleOverrides!.imageUrl as string}
                      alt={card.semanticContent.title ?? ""}
                      className="h-full max-h-80 w-full object-cover"
                    />
                    {imgCaption && (
                      <figcaption
                        className="px-3 py-2 text-center text-xs"
                        style={{
                          backgroundColor: theme.tokens.colors.surface,
                          color: theme.tokens.colors.mutedText,
                        }}
                      >
                        {imgCaption}
                      </figcaption>
                    )}
                  </figure>
                )}
              </div>

              {!isSplit && typeof card.styleOverrides?.imageUrl === "string" && (
                <figure className="relative mt-6 overflow-hidden rounded-2xl border border-neutral-500/15 shadow-sm">
                  <img
                    src={card.styleOverrides.imageUrl}
                    alt={card.semanticContent.title ?? ""}
                    className="max-h-80 w-full object-cover"
                  />
                  {imgCaption && (
                    <figcaption
                      className="px-3 py-2 text-center text-xs"
                      style={{
                        backgroundColor: theme.tokens.colors.surface,
                        color: theme.tokens.colors.mutedText,
                      }}
                    >
                      {imgCaption}
                    </figcaption>
                  )}
                </figure>
              )}

              {card.semanticContent.metrics && card.semanticContent.metrics.length > 0 && (
                <div className="relative">
                  <div className="mt-8 grid gap-4 sm:grid-cols-3">
                    {card.semanticContent.metrics.map((m, mi) => (
                      <div
                        key={mi}
                        className="rounded-2xl p-6"
                        style={{
                          backgroundColor: theme.tokens.colors.surface,
                          borderTop: `3px solid ${theme.tokens.colors.accent}`,
                        }}
                      >
                        <p className="text-3xl font-extrabold" style={{ color: theme.tokens.colors.accent }}>
                          {m.value}
                        </p>
                        <p className="mt-1 text-sm font-medium">{m.label}</p>
                        {m.delta && (
                          <p className="mt-1 text-xs" style={{ color: theme.tokens.colors.mutedText }}>
                            {m.delta}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                  <MetricsBarChart metrics={card.semanticContent.metrics} theme={theme} />
                </div>
              )}

              {card.semanticContent.bullets && card.semanticContent.bullets.length > 0 && (
                <ul
                  className={`relative mt-8 grid gap-4 ${
                    card.layoutId === "two-column-compare" || card.layoutId === "split-image-right"
                      ? "sm:grid-cols-2"
                      : isTimeline || isGrid
                        ? "sm:grid-cols-3"
                        : "grid-cols-1"
                  }`}
                >
                  {card.semanticContent.bullets.map((b, bi) => (
                    <li
                      key={bi}
                      className="rounded-2xl border border-neutral-500/15 p-5 text-base leading-relaxed shadow-sm"
                      style={{
                        backgroundColor: theme.tokens.colors.surface,
                        borderTop: isTimeline || isGrid ? `3px solid ${theme.tokens.colors.accent}` : undefined,
                        borderLeft: !isTimeline && !isGrid ? `4px solid ${theme.tokens.colors.accent}` : undefined,
                      }}
                    >
                      {(isTimeline || isGrid) && (
                        <span
                          className="mb-2 inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] font-bold text-white"
                          style={{ backgroundColor: theme.tokens.colors.accent }}
                        >
                          {String(bi + 1).padStart(2, "0")}
                        </span>
                      )}
                      {b}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </main>

      <footer className="mx-auto mt-12 max-w-5xl text-center text-xs" style={{ color: theme.tokens.colors.mutedText }}>
        Criado com <Link href="/landing" className="font-semibold underline">CREATIVE</Link> — Imagine. Create. Transform. Publish.
      </footer>
    </div>
  );
}
