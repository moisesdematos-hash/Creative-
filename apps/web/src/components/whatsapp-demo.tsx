"use client";

import { ArrowRight, CheckCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

interface DemoScenario {
  id: string;
  label: string;
  userMessage: string;
  replyTitle: string;
  replyDetails: string;
  meta: string;
  slides: string[];
}

const SCENARIOS: DemoScenario[] = [
  {
    id: "pitch",
    label: "Pitch Deck IA",
    userMessage: "Cria um pitch deck de 6 slides para a minha startup de IA.",
    replyTitle: "Apresentação pronta · 6 slides · 16:9",
    replyDetails:
      "Estruturei problema, solução, mercado, produto, indicadores e plano de execução com tema Tecnológico.",
    meta: "PPTX + PDF prontos",
    slides: ["Capa Executiva", "Oportunidade", "Solução", "Modelo", "KPIs", "Roadmap"],
  },
  {
    id: "ebook",
    label: "E-book",
    userMessage: "Transforma as minhas notas num e-book executivo sobre liderança.",
    replyTitle: "Documento editorial · A4 · Índice automático",
    replyDetails:
      "Organizei capa, sumário executivo, capítulos numerados e referências mantendo todos os factos originais.",
    meta: "Editorial A4",
    slides: ["Capa", "Sumário", "Cultura", "Decisão", "Equipas", "Conclusão"],
  },
  {
    id: "social",
    label: "Carrossel Instagram",
    userMessage: "Cria um carrossel de 5 cartões para Instagram sobre produtividade.",
    replyTitle: "Carrossel social · 1080×1350 (4:5)",
    replyDetails:
      "Escrevi gancho inicial, 3 ideias práticas e chamada à ação pronta para publicar.",
    meta: "Instagram + LinkedIn",
    slides: ["Gancho", "Foco", "Prioridade", "Rotina", "CTA"],
  },
];

export function WhatsappDemo() {
  const [activeId, setActiveId] = useState(SCENARIOS[0]!.id);
  const scenario = SCENARIOS.find((s) => s.id === activeId) ?? SCENARIOS[0]!;

  return (
    <div className="grid items-center gap-8 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-5">
        <span
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "var(--bg-subtle)",
            color: "var(--fg-muted)",
          }}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Fluxo instantâneo
        </span>
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Tão simples quanto enviar uma mensagem.
        </h2>
        <p className="text-base leading-relaxed" style={{ color: "var(--fg-muted)" }}>
          Escreva o que precisa em linguagem natural. O orquestrador planeia,
          escolhe o layout adequado e entrega um projeto editável pronto a
          apresentar ou exportar.
        </p>

        <div className="flex flex-wrap gap-2 pt-2">
          {SCENARIOS.map((item) => {
            const active = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className="btn-press tap-target rounded-full border px-4 py-2 text-xs font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  borderColor: active ? "var(--accent)" : "var(--border)",
                  backgroundColor: active ? "var(--accent)" : "var(--bg-elevated)",
                  color: active ? "var(--accent-fg)" : "var(--fg)",
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="pt-2">
          <Link
            href="/"
            className="btn-press tap-target inline-flex items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline"
          >
            Experimentar agora no workspace
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Fixed min-height guarantees zero layout shift (CLS = 0) when switching scenarios */}
      <div className="lg:col-span-7">
        <div
          className="overflow-hidden rounded-3xl border shadow-sm"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "var(--wa-bg)",
          }}
        >
          {/* Mock WhatsApp Header */}
          <div
            className="flex items-center justify-between border-b px-5 py-3.5"
            style={{
              borderColor: "var(--border)",
              backgroundColor: "var(--bg-elevated)",
            }}
          >
            <div className="flex items-center gap-3">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-full"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "var(--accent-fg)",
                }}
              >
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold">CREATIVE AI</p>
                <p className="text-[11px]" style={{ color: "var(--fg-subtle)" }}>
                  online · demonstração interativa
                </p>
              </div>
            </div>
            <span
              className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
              style={{
                backgroundColor: "var(--bg-subtle)",
                color: "var(--fg-muted)",
              }}
            >
              {scenario.meta}
            </span>
          </div>

          {/* Messages */}
          <div
            key={scenario.id}
            className="flex min-h-[300px] flex-col justify-between gap-4 p-5 sm:p-6"
          >
            <div className="space-y-3">
              <div
                className="animate-msg ml-auto max-w-[85%] rounded-2xl rounded-tr-sm px-4 py-3 text-sm shadow-sm"
                style={{
                  backgroundColor: "var(--wa-outgoing)",
                  color: "var(--wa-fg)",
                }}
              >
                <p>{scenario.userMessage}</p>
                <div className="mt-1 flex items-center justify-end gap-1 text-[10px] opacity-65">
                  <span>19:18</span>
                  <CheckCheck className="h-3.5 w-3.5" />
                </div>
              </div>

              <div
                className="animate-msg mr-auto max-w-[90%] rounded-2xl rounded-tl-sm px-4 py-3.5 text-sm shadow-sm"
                style={{
                  backgroundColor: "var(--wa-incoming)",
                  color: "var(--wa-fg)",
                  animationDelay: "90ms",
                }}
              >
                <p className="font-semibold">{scenario.replyTitle}</p>
                <p className="mt-1 text-xs leading-relaxed opacity-85">
                  {scenario.replyDetails}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {scenario.slides.map((s, i) => (
                    <span
                      key={s}
                      className="rounded-md border px-2 py-1 text-[11px] font-medium"
                      style={{
                        borderColor: "var(--border)",
                        backgroundColor: "var(--bg-subtle)",
                        color: "var(--fg)",
                      }}
                    >
                      {i + 1}. {s}
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between border-t pt-2.5 text-[11px]" style={{ borderColor: "var(--border)" }}>
                  <span className="opacity-65">Gerado em segundos</span>
                  <Link
                    href="/studio"
                    className="inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline"
                    style={{ color: "var(--fg)" }}
                  >
                    Abrir no Studio
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
