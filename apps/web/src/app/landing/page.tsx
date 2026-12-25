import {
  ArrowRight,
  Check,
  FileText,
  Globe,
  Layers,
  Presentation,
  Share2,
  ShieldCheck,
  Sparkles,
  Wand2,
  Workflow,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { WhatsappDemo } from "@/components/whatsapp-demo";

const STUDIOS = [
  {
    icon: Presentation,
    name: "Presentation Studio",
    desc: "Pitch decks, aulas e apresentações executivas com layouts inteligentes, ecrã inteiro e exportação PPTX/PDF editável.",
    tag: "16:9 · PPTX · PDF",
  },
  {
    icon: FileText,
    name: "Document Studio",
    desc: "Relatórios, propostas e e-books com composição editorial A4, índice automático, capítulos e referências preservadas.",
    tag: "A4 · Editorial",
  },
  {
    icon: Globe,
    name: "Website Studio",
    desc: "Landing pages e microsites responsivos com SEO básico, Open Graph e estrutura pronta para publicação.",
    tag: "Responsivo · SEO",
  },
  {
    icon: Share2,
    name: "Social Studio",
    desc: "Carrosséis e publicações adaptadas aos formatos exatos do Instagram (4:5, 1:1, 9:16) e LinkedIn.",
    tag: "4:5 · 1:1 · 9:16",
  },
  {
    icon: Workflow,
    name: "Visual Design Studio",
    desc: "Fluxogramas, cronogramas e diagramas declarativos em SVG nítido, sempre alinhados com a identidade visual.",
    tag: "SVG Declarativo",
  },
  {
    icon: Wand2,
    name: "AI Design Agent",
    desc: "Edição cirúrgica por linguagem natural: altere apenas a capa, reduza texto ou troque o tema preservando todo o resto.",
    tag: "Versões · Undo",
  },
];

const PILLARS = [
  {
    icon: Zap,
    title: "Multi-provider inteligente",
    desc: "Roteamento automático entre Groq, Gemini e OpenRouter com fallback resiliente e controlo de orçamento diário.",
  },
  {
    icon: Layers,
    title: "9 temas WCAG AA",
    desc: "Separação estrita entre conteúdo e design: mude de Minimalista a Luxo ou Tecnológico sem perder uma linha.",
  },
  {
    icon: ShieldCheck,
    title: "Segurança por omissão",
    desc: "Isolamento multi-tenant com RLS no PostgreSQL, escape XSS, proteção SSRF e defesa contra prompt injection.",
  },
];

const PLANS = [
  {
    name: "FREE",
    price: "€0",
    subtitle: "Para experimentar sem compromisso",
    features: ["100 créditos / mês", "Até 5 projetos", "Exportação HTML e PDF", "Temas base WCAG AA"],
    highlighted: false,
  },
  {
    name: "PRO",
    price: "Em breve",
    subtitle: "Para criadores e consultores",
    features: ["1.000 créditos / mês", "Até 50 projetos", "Exportação PPTX, SVG e PNG", "Temas premium + Brand Kit"],
    highlighted: true,
  },
  {
    name: "BUSINESS",
    price: "Em breve",
    subtitle: "Para equipas em crescimento",
    features: ["5.000 créditos / mês", "Projetos ilimitados", "Até 25 membros", "Identidade visual centralizada"],
    highlighted: false,
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--bg)", color: "var(--fg)" }}>
      {/* Sticky Header */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          borderColor: "var(--border)",
          backgroundColor: "color-mix(in srgb, var(--bg) 82%, transparent)",
        }}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/landing" className="flex items-center gap-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg"
              style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
            >
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold tracking-[0.18em]">CREATIVE</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm md:flex" style={{ color: "var(--fg-muted)" }}>
            <a href="#estudios" className="transition hover:opacity-100">Estúdios</a>
            <a href="#demo" className="transition hover:opacity-100">Demo</a>
            <a href="#arquitetura" className="transition hover:opacity-100">Arquitetura</a>
            <a href="#planos" className="transition hover:opacity-100">Planos</a>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/"
              className="btn-press tap-target inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
              style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
            >
              Criar agora
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-5 pb-20 pt-20 sm:px-8 sm:pt-28">
          <div className="mx-auto max-w-3xl text-center">
            <div
              className="animate-enter inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-medium"
              style={{
                borderColor: "var(--border)",
                backgroundColor: "var(--bg-elevated)",
                color: "var(--fg-muted)",
              }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Imagine · Create · Transform · Publish
            </div>

            <h1 className="animate-enter-delay-1 mt-6 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
              Da ideia ao produto digital em segundos.
            </h1>

            <p
              className="animate-enter-delay-2 mx-auto mt-5 max-w-2xl text-base leading-relaxed sm:text-lg"
              style={{ color: "var(--fg-muted)" }}
            >
              O CREATIVE transforma instruções simples, notas ou documentos em
              apresentações, relatórios, websites, carrosséis e diagramas com
              rigor editorial e simplicidade absoluta.
            </p>

            <div className="animate-enter-delay-2 mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/"
                className="btn-press tap-target inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-7 text-sm font-semibold sm:w-auto"
                style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
              >
                <Sparkles className="h-4 w-4" />
                Começar gratuitamente
              </Link>
              <Link
                href="/studio"
                className="btn-press tap-target inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border px-7 text-sm font-medium sm:w-auto"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--bg-elevated)",
                  color: "var(--fg)",
                }}
              >
                Abrir Presentation Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Stable Hero Preview Frame (explicit aspect/min-height for zero CLS) */}
          <div className="animate-enter-delay-2 mx-auto mt-14 max-w-5xl">
            <div className="surface-card overflow-hidden rounded-3xl p-4 shadow-sm sm:p-6">
              <div
                className="flex min-h-[260px] flex-col justify-between rounded-2xl border p-6 sm:min-h-[300px] sm:p-10"
                style={{
                  borderColor: "var(--border)",
                  backgroundColor: "var(--bg-subtle)",
                }}
              >
                <div className="flex items-center justify-between text-xs" style={{ color: "var(--fg-subtle)" }}>
                  <span className="font-mono">creative.studio / 16:9</span>
                  <span>v2 · Assistente IA ativo</span>
                </div>
                <div className="my-6 grid gap-6 md:grid-cols-12 md:items-end">
                  <div className="md:col-span-7">
                    <p className="text-xs font-medium uppercase tracking-[0.18em]" style={{ color: "var(--fg-subtle)" }}>
                      Estratégia Digital 2026
                    </p>
                    <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-4xl">
                      Inteligência artificial com design que se destaca.
                    </h2>
                  </div>
                  <div className="grid grid-cols-2 gap-3 md:col-span-5">
                    {[
                      { k: "5", l: "Estúdios integrados" },
                      { k: "9", l: "Temas WCAG AA" },
                      { k: "PPTX", l: "Exportação editável" },
                      { k: "0", l: "Fricção para começar" },
                    ].map((stat) => (
                      <div
                        key={stat.l}
                        className="rounded-xl border p-3.5"
                        style={{
                          borderColor: "var(--border)",
                          backgroundColor: "var(--bg-elevated)",
                        }}
                      >
                        <p className="text-xl font-semibold tracking-tight">{stat.k}</p>
                        <p className="mt-0.5 text-[11px]" style={{ color: "var(--fg-muted)" }}>
                          {stat.l}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5 Studios + AI Design Agent */}
        <section id="estudios" className="border-t py-20 sm:py-24" style={{ borderColor: "var(--border)" }}>
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--fg-subtle)" }}>
                Multiformat Creation Engine
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Um único motor para todos os seus formatos.
              </h2>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {STUDIOS.map((studio) => {
                const Icon = studio.icon;
                return (
                  <article
                    key={studio.name}
                    className="surface-card surface-card-interactive flex h-full flex-col justify-between rounded-2xl p-6"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span
                          className="flex h-10 w-10 items-center justify-center rounded-xl border"
                          style={{
                            borderColor: "var(--border)",
                            backgroundColor: "var(--bg-subtle)",
                          }}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                          style={{
                            backgroundColor: "var(--bg-subtle)",
                            color: "var(--fg-muted)",
                          }}
                        >
                          {studio.tag}
                        </span>
                      </div>
                      <h3 className="mt-5 text-lg font-semibold tracking-tight">
                        {studio.name}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                        {studio.desc}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Interactive WhatsApp Demo */}
        <section id="demo" className="border-t py-20 sm:py-24" style={{ borderColor: "var(--border)" }}>
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <WhatsappDemo />
          </div>
        </section>

        {/* Engineering Pillars */}
        <section id="arquitetura" className="border-t py-20 sm:py-24" style={{ borderColor: "var(--border)" }}>
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="grid gap-6 md:grid-cols-3">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div key={pillar.title} className="surface-card rounded-2xl p-6">
                    <Icon className="h-5 w-5" style={{ color: "var(--fg)" }} />
                    <h3 className="mt-4 text-base font-semibold">{pillar.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                      {pillar.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Plans */}
        <section id="planos" className="border-t py-20 sm:py-24" style={{ borderColor: "var(--border)" }}>
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--fg-subtle)" }}>
                Planos transparentes
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Comece grátis. Escale quando precisar.
              </h2>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {PLANS.map((plan) => (
                <div
                  key={plan.name}
                  className="surface-card flex flex-col justify-between rounded-2xl p-6"
                  style={{
                    borderColor: plan.highlighted ? "var(--accent)" : "var(--border)",
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold tracking-[0.16em]">
                        {plan.name}
                      </span>
                      {plan.highlighted && (
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: "var(--accent)",
                            color: "var(--accent-fg)",
                          }}
                        >
                          Recomendado
                        </span>
                      )}
                    </div>
                    <p className="mt-4 text-3xl font-semibold tracking-tight">{plan.price}</p>
                    <p className="mt-1 text-xs" style={{ color: "var(--fg-muted)" }}>
                      {plan.subtitle}
                    </p>
                    <ul className="mt-6 space-y-2.5 text-sm">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-center gap-2">
                          <Check className="h-4 w-4 shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href="/login"
                    className="btn-press tap-target mt-8 inline-flex h-11 items-center justify-center rounded-full border text-sm font-medium"
                    style={{
                      backgroundColor: plan.highlighted ? "var(--accent)" : "transparent",
                      color: plan.highlighted ? "var(--accent-fg)" : "var(--fg)",
                      borderColor: plan.highlighted ? "var(--accent)" : "var(--border-strong)",
                    }}
                  >
                    {plan.name === "FREE" ? "Criar conta gratuita" : "Saber mais"}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="border-t py-20" style={{ borderColor: "var(--border)" }}>
          <div className="mx-auto max-w-3xl px-5 text-center sm:px-8">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Pronto para criar com menos esforço e mais excelência?
            </h2>
            <p className="mt-3 text-sm sm:text-base" style={{ color: "var(--fg-muted)" }}>
              Inicie no workspace em segundos. Sem formulários longos.
            </p>
            <div className="mt-7">
              <Link
                href="/"
                className="btn-press tap-target inline-flex h-12 items-center gap-2 rounded-full px-8 text-sm font-semibold"
                style={{ backgroundColor: "var(--accent)", color: "var(--accent-fg)" }}
              >
                <Sparkles className="h-4 w-4" />
                O que vamos criar hoje?
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-10" style={{ borderColor: "var(--border)" }}>
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 text-xs sm:flex-row sm:px-8" style={{ color: "var(--fg-subtle)" }}>
          <p>© 2026 CREATIVE — Imagine. Create. Transform. Publish.</p>
          <div className="flex items-center gap-5">
            <Link href="/" className="hover:underline">Workspace</Link>
            <Link href="/studio" className="hover:underline">Studio</Link>
            <Link href="/projects" className="hover:underline">Projetos</Link>
            <Link href="/login" className="hover:underline">Entrar</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
