import type {
  Card,
  CardType,
  SemanticContent,
} from "@creative/core-schema";
import { getThemeBySlug, themeToCssVariables } from "@creative/design-system";

function generateId(): string {
  return globalThis.crypto.randomUUID();
}

export interface LayoutDefinition {
  id: string;
  label: string;
  description: string;
  supportedCardTypes: readonly CardType[];
  columns: 1 | 2 | 3;
}

export const LAYOUT_CATALOG: readonly LayoutDefinition[] = [
  {
    id: "hero-centered",
    label: "Capa Central",
    description: "Título principal em destaque com subtítulo limpo.",
    supportedCardTypes: ["cover", "section", "cta"],
    columns: 1,
  },
  {
    id: "split-media-left",
    label: "Imagem à Esquerda",
    description: "Composição equilibrada entre recurso visual e texto.",
    supportedCardTypes: ["cover", "content", "section"],
    columns: 2,
  },
  {
    id: "editorial-stack",
    label: "Editorial Vertical",
    description: "Fluxo narrativo otimizado para leitura fluida.",
    supportedCardTypes: ["content", "section", "quote", "summary"],
    columns: 1,
  },
  {
    id: "two-column-compare",
    label: "Comparação em Colunas",
    description: "Lado a lado para contrastar alternativas ou cenários.",
    supportedCardTypes: ["comparison", "content"],
    columns: 2,
  },
  {
    id: "horizontal-timeline",
    label: "Linha Temporal",
    description: "Etapas sequenciais com clareza cronológica.",
    supportedCardTypes: ["timeline", "content"],
    columns: 3,
  },
  {
    id: "kpi-grid",
    label: "Grelha de Indicadores",
    description: "Destaque quantitativo para métricas-chave.",
    supportedCardTypes: ["metrics", "summary"],
    columns: 3,
  },
  {
    id: "chart-with-insight",
    label: "Gráfico e Análise",
    description: "Visualização de dados acompanhada de síntese editorial.",
    supportedCardTypes: ["chart", "metrics"],
    columns: 2,
  },
  {
    id: "structured-flow",
    label: "Fluxograma Estruturado",
    description: "Relações e decisões em nós organizados.",
    supportedCardTypes: ["diagram", "timeline"],
    columns: 1,
  },
  {
    id: "synthesis-cards",
    label: "Cartões de Síntese",
    description: "Resumo visual em pontos acionáveis.",
    supportedCardTypes: ["summary", "content", "metrics"],
    columns: 3,
  },
  {
    id: "centered-cta",
    label: "Chamada à Ação",
    description: "Fecho direto focado na próxima decisão do utilizador.",
    supportedCardTypes: ["cta", "summary"],
    columns: 1,
  },
];

export function selectBestLayout(
  cardType: CardType,
  content: SemanticContent,
  index = 0
): string {
  if (cardType === "comparison") return "two-column-compare";
  if (cardType === "timeline") return "horizontal-timeline";
  if (cardType === "chart") return "chart-with-insight";
  if (cardType === "diagram") return "structured-flow";
  if (cardType === "cta") return "centered-cta";
  if (cardType === "cover") return "hero-centered";
  if (cardType === "summary") return "synthesis-cards";
  if (cardType === "metrics" || (content.metrics && content.metrics.length >= 2)) {
    return "kpi-grid";
  }
  return index % 2 === 0 ? "split-media-left" : "editorial-stack";
}

function reindex(cards: Card[]): Card[] {
  return cards.map((card, i) => ({ ...card, orderIndex: i }));
}

export function addCard(
  cards: Card[],
  input: {
    projectId: string;
    cardType: CardType;
    semanticContent: SemanticContent;
    layoutId?: string;
    atIndex?: number;
  }
): Card[] {
  const index = input.atIndex ?? cards.length;
  const newCard: Card = {
    id: generateId(),
    projectId: input.projectId,
    orderIndex: index,
    cardType: input.cardType,
    layoutId: input.layoutId ?? selectBestLayout(input.cardType, input.semanticContent, index),
    semanticContent: input.semanticContent,
    styleOverrides: {},
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
  };
  const next = [...cards];
  next.splice(Math.max(0, Math.min(index, next.length)), 0, newCard);
  return reindex(next);
}

export function removeCard(cards: Card[], cardId: string): Card[] {
  return reindex(cards.filter((c) => c.id !== cardId));
}

export function duplicateCard(cards: Card[], cardId: string): Card[] {
  const idx = cards.findIndex((c) => c.id === cardId);
  if (idx === -1) return cards;
  const source = cards[idx]!;
  const copy: Card = {
    ...source,
    id: generateId(),
    semanticContent: structuredClone(source.semanticContent),
    styleOverrides: structuredClone(source.styleOverrides),
    updatedAt: new Date().toISOString(),
  };
  const next = [...cards];
  next.splice(idx + 1, 0, copy);
  return reindex(next);
}

export function reorderCards(cards: Card[], fromIndex: number, toIndex: number): Card[] {
  if (
    fromIndex < 0 ||
    fromIndex >= cards.length ||
    toIndex < 0 ||
    toIndex >= cards.length ||
    fromIndex === toIndex
  ) {
    return cards;
  }
  const next = [...cards];
  const [moved] = next.splice(fromIndex, 1);
  if (!moved) return cards;
  next.splice(toIndex, 0, moved);
  return reindex(next);
}

export function updateCardContent(
  cards: Card[],
  cardId: string,
  patch: Partial<SemanticContent>
): Card[] {
  return cards.map((card) =>
    card.id === cardId
      ? {
          ...card,
          semanticContent: { ...card.semanticContent, ...patch },
          updatedAt: new Date().toISOString(),
        }
      : card
  );
}

export function switchCardLayout(
  cards: Card[],
  cardId: string,
  layoutId: string
): Card[] {
  if (!LAYOUT_CATALOG.some((l) => l.id === layoutId)) {
    throw new Error(`Layout desconhecido: "${layoutId}".`);
  }
  return cards.map((card) =>
    card.id === cardId
      ? {
          ...card,
          layoutId,
          updatedAt: new Date().toISOString(),
        }
      : card
  );
}

export interface ThemedCardRenderSpec {
  themeSlug: string;
  cssVariables: Record<string, string>;
  cards: Card[];
}

export function applyThemeToCards(cards: Card[], themeSlug: string): ThemedCardRenderSpec {
  const theme = getThemeBySlug(themeSlug);
  return {
    themeSlug: theme.slug,
    cssVariables: themeToCssVariables(theme.tokens),
    // Content and layout structure are strictly preserved when switching themes.
    cards: cards.map((c) => ({ ...c })),
  };
}

export interface RawChartDatum {
  label: string;
  value: number;
}

export interface NormalizedChartDatum extends RawChartDatum {
  percentageOfMax: number;
  sharePercent: number;
}

/**
 * Normalizes quantitative data strictly from source inputs without altering values.
 */
export function normalizeChartSeries(data: RawChartDatum[]): NormalizedChartDatum[] {
  if (data.length === 0) return [];
  const maxVal = Math.max(...data.map((d) => Math.abs(d.value)), 0);
  const total = data.reduce((sum, d) => sum + Math.max(0, d.value), 0);

  return data.map((d) => ({
    label: d.label,
    value: d.value,
    percentageOfMax: maxVal === 0 ? 0 : Number(((Math.abs(d.value) / maxVal) * 100).toFixed(2)),
    sharePercent: total === 0 ? 0 : Number(((Math.max(0, d.value) / total) * 100).toFixed(2)),
  }));
}
