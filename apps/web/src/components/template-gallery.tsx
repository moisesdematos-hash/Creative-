"use client";

import type { Card } from "@creative/core-schema";
import { ArrowRight, FileText, Globe, Presentation, Share2, Workflow } from "lucide-react";

export interface StarterTemplate {
  id: string;
  title: string;
  category: string;
  themeSlug: string;
  description: string;
  icon: typeof Presentation;
  cards: Card[];
}

const PID = "550e8400-e29b-41d4-a716-446655440000";
const NOW = new Date().toISOString();

export const STARTER_TEMPLATES: readonly StarterTemplate[] = [
  {
    id: "pitch-ia",
    title: "Pitch Deck Startup IA",
    category: "Apresentação · 16:9",
    themeSlug: "tecnologico",
    description: "Capa de impacto, problema, solução, KPIs com gráfico e roadmap.",
    icon: Presentation,
    cards: [
      {
        id: "550e8400-e29b-41d4-a716-100000000001",
        projectId: PID,
        orderIndex: 0,
        cardType: "cover",
        layoutId: "hero-centered",
        semanticContent: {
          title: "NovaEra AI",
          subtitle: "Automatização inteligente para **equipas modernas**",
        },
        styleOverrides: {},
        schemaVersion: 1,
        updatedAt: NOW,
      },
      {
        id: "550e8400-e29b-41d4-a716-100000000002",
        projectId: PID,
        orderIndex: 1,
        cardType: "comparison",
        layoutId: "two-column-compare",
        semanticContent: {
          title: "Antes vs. Com NovaEra AI",
          subtitle: "Ganhos diretos de tempo e consistência.",
          bullets: [
            "Processo manual: horas em tarefas repetitivas",
            "Com IA: execução estruturada em segundos",
            "Sem visibilidade de custos e métricas",
            "Governação e auditoria em tempo real",
          ],
        },
        styleOverrides: {},
        schemaVersion: 1,
        updatedAt: NOW,
      },
      {
        id: "550e8400-e29b-41d4-a716-100000000003",
        projectId: PID,
        orderIndex: 2,
        cardType: "metrics",
        layoutId: "kpi-grid",
        semanticContent: {
          title: "Indicadores de Tração",
          subtitle: "Métricas de exemplo editáveis diretamente no Studio.",
          metrics: [
            { label: "Redução de tempo", value: "80%", delta: "Meta" },
            { label: "Adoção ativa", value: "94%", delta: "Piloto" },
            { label: "Retorno estimado", value: "4.2×", delta: "12 meses" },
          ],
        },
        styleOverrides: {},
        schemaVersion: 1,
        updatedAt: NOW,
      },
      {
        id: "550e8400-e29b-41d4-a716-100000000004",
        projectId: PID,
        orderIndex: 3,
        cardType: "timeline",
        layoutId: "horizontal-timeline",
        semanticContent: {
          title: "Roadmap 2026",
          bullets: [
            "Q1: Validação com clientes piloto",
            "Q2: Escala comercial e parcerias",
            "Q3: Expansão internacional e API",
          ],
        },
        styleOverrides: {},
        schemaVersion: 1,
        updatedAt: NOW,
      },
    ],
  },
  {
    id: "relatorio-executivo",
    title: "Relatório Executivo A4",
    category: "Documento · A4",
    themeSlug: "corporativo",
    description: "Estrutura editorial pronta com sumário, análise e recomendações.",
    icon: FileText,
    cards: [
      {
        id: "550e8400-e29b-41d4-a716-200000000001",
        projectId: PID,
        orderIndex: 0,
        cardType: "cover",
        layoutId: "hero-centered",
        semanticContent: {
          title: "Relatório Estratégico 2026",
          subtitle: "Síntese executiva, riscos e plano de ação.",
        },
        styleOverrides: {},
        schemaVersion: 1,
        updatedAt: NOW,
      },
      {
        id: "550e8400-e29b-41d4-a716-200000000002",
        projectId: PID,
        orderIndex: 1,
        cardType: "content",
        layoutId: "editorial-stack",
        semanticContent: {
          title: "Sumário Executivo",
          subtitle: "Decisões prioritárias para o próximo trimestre.",
          bullets: [
            "Consolidar canais digitais de maior retorno",
            "Automatizar fluxos internos de produção",
            "Manter controlo rigoroso de custos operacionais",
          ],
        },
        styleOverrides: {},
        schemaVersion: 1,
        updatedAt: NOW,
      },
    ],
  },
  {
    id: "landing-produto",
    title: "Landing Page de Produto",
    category: "Website · SEO",
    themeSlug: "moderno",
    description: "Hero, benefícios, prova social e chamada à ação pronta a exportar.",
    icon: Globe,
    cards: [
      {
        id: "550e8400-e29b-41d4-a716-300000000001",
        projectId: PID,
        orderIndex: 0,
        cardType: "cover",
        layoutId: "hero-centered",
        semanticContent: {
          title: "Lança mais rápido com menos esforço",
          subtitle: "A plataforma simples para equipas que valorizam excelência.",
        },
        styleOverrides: {},
        schemaVersion: 1,
        updatedAt: NOW,
      },
      {
        id: "550e8400-e29b-41d4-a716-300000000002",
        projectId: PID,
        orderIndex: 1,
        cardType: "cta",
        layoutId: "centered-cta",
        semanticContent: {
          title: "Começa gratuitamente hoje",
          subtitle: "Sem cartão e sem configuração complexa.",
        },
        styleOverrides: {},
        schemaVersion: 1,
        updatedAt: NOW,
      },
    ],
  },
  {
    id: "carrossel-social",
    title: "Carrossel Multiplataforma",
    category: "Social · PNG 4:5 / 9:16",
    themeSlug: "criativo",
    description: "Gancho visual, 3 dicas acionáveis e CTA final para redes sociais.",
    icon: Share2,
    cards: [
      {
        id: "550e8400-e29b-41d4-a716-400000000001",
        projectId: PID,
        orderIndex: 0,
        cardType: "cover",
        layoutId: "hero-centered",
        semanticContent: {
          title: "3 hábitos que duplicam o seu foco",
          subtitle: "Desliza para ver o guia prático →",
        },
        styleOverrides: {},
        schemaVersion: 1,
        updatedAt: NOW,
      },
      {
        id: "550e8400-e29b-41d4-a716-400000000002",
        projectId: PID,
        orderIndex: 1,
        cardType: "summary",
        layoutId: "synthesis-cards",
        semanticContent: {
          title: "Resumo Prático",
          bullets: [
            "Blocos de 90 min sem notificações",
            "Máximo 3 prioridades por dia",
            "Revisão rápida de 5 min ao final",
          ],
        },
        styleOverrides: {},
        schemaVersion: 1,
        updatedAt: NOW,
      },
    ],
  },
  {
    id: "fluxo-onboarding",
    title: "Fluxograma de Onboarding",
    category: "Visual · Timeline",
    themeSlug: "educativo",
    description: "Jornada clara do primeiro contacto à ativação do cliente.",
    icon: Workflow,
    cards: [
      {
        id: "550e8400-e29b-41d4-a716-500000000001",
        projectId: PID,
        orderIndex: 0,
        cardType: "timeline",
        layoutId: "horizontal-timeline",
        semanticContent: {
          title: "Jornada de Onboarding",
          subtitle: "4 passos simples para ativar cada novo cliente.",
          bullets: [
            "Registo e diagnóstico inicial",
            "Configuração guiada do workspace",
            "Primeiro projeto publicado",
            "Acompanhamento de resultados",
          ],
        },
        styleOverrides: {},
        schemaVersion: 1,
        updatedAt: NOW,
      },
    ],
  },
];

export function TemplateGallery({
  onSelect,
}: {
  onSelect: (template: StarterTemplate) => void;
}) {
  return (
    <section className="mt-10 w-full">
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--fg-subtle)" }}>
          Começar com um template pronto
        </h2>
        <span className="text-[11px]" style={{ color: "var(--fg-subtle)" }}>
          1 clique → Studio
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {STARTER_TEMPLATES.map((tpl) => {
          const Icon = tpl.icon;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onSelect(tpl)}
              className="surface-card surface-card-interactive btn-press flex flex-col justify-between rounded-2xl p-4 text-left"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: "var(--accent-soft)",
                      color: "var(--accent-soft-fg)",
                    }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-[10px] font-medium" style={{ color: "var(--fg-subtle)" }}>
                    {tpl.category}
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold">{tpl.title}</p>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--fg-muted)" }}>
                  {tpl.description}
                </p>
              </div>
              <span
                className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold"
                style={{ color: "var(--accent)" }}
              >
                Usar template
                <ArrowRight className="h-3 w-3" />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
