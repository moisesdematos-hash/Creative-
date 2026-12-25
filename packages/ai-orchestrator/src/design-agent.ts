import type { Card } from "@creative/core-schema";

export interface DesignAgentRequest {
  instruction: string;
  cards: Card[];
  themeSlug: string;
  selectedCardId?: string;
  currentVersion: number;
}

export interface DesignAgentPatchResult {
  summary: string;
  newThemeSlug: string;
  cards: Card[];
  affectedCardIds: string[];
  newVersion: number;
  createdAt: string;
}

export class ScopeViolationError extends Error {
  constructor(public readonly cardId: string) {
    super(`Violação de escopo: o agente tentou alterar o cartão não autorizado "${cardId}".`);
    this.name = "ScopeViolationError";
  }
}

export function assertPatchWithinScope(
  before: Card[],
  after: Card[],
  allowedCardIds: ReadonlySet<string>
): void {
  if (before.length !== after.length) {
    throw new Error("Violação de estrutura: o número de cartões foi alterado inesperadamente.");
  }
  for (let i = 0; i < before.length; i++) {
    const prev = before[i]!;
    const next = after[i]!;
    if (prev.id !== next.id) {
      throw new ScopeViolationError(next.id);
    }
    const changed =
      prev.layoutId !== next.layoutId ||
      prev.cardType !== next.cardType ||
      JSON.stringify(prev.semanticContent) !== JSON.stringify(next.semanticContent);
    if (changed && !allowedCardIds.has(prev.id)) {
      throw new ScopeViolationError(prev.id);
    }
  }
}

const THEME_PATTERNS: Array<{ slug: string; regex: RegExp }> = [
  { slug: "luxo", regex: /\b(luxo|premium|elegante|sofisticad\w*)\b/i },
  { slug: "minimalista", regex: /\b(minimalista|limpo|clean)\b/i },
  { slug: "tecnologico", regex: /\b(tecnol[oó]gico|tech|escuro|dark|futurista)\b/i },
  { slug: "corporativo", regex: /\b(corporativo|executivo|formal|s[oó]brio)\b/i },
  { slug: "editorial", regex: /\b(editorial|revista|cl[aá]ssico)\b/i },
  { slug: "moderno", regex: /\b(moderno|contempor[aâ]neo)\b/i },
  { slug: "educativo", regex: /\b(educativo|did[aá]tico|aula)\b/i },
  { slug: "criativo", regex: /\b(criativo|vibrante|ousado)\b/i },
  { slug: "institucional", regex: /\b(institucional|oficial)\b/i },
];

function condenseText(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length <= 72) return trimmed;
  return `${trimmed.slice(0, 69).replace(/\s+\S*$/, "")}…`;
}

/**
 * Applies a surgical natural-language design instruction to the project,
 * modifying ONLY the targeted card(s) or theme and creating a new version snapshot.
 */
export function applyDesignAgentInstruction(
  request: DesignAgentRequest
): DesignAgentPatchResult {
  const instruction = request.instruction.trim();
  let newThemeSlug = request.themeSlug;
  const changes: string[] = [];
  const allowedIds = new Set<string>();
  const affectedCardIds = new Set<string>();

  // Detect theme change request
  const themeMatch = THEME_PATTERNS.find((t) => t.regex.test(instruction));
  if (themeMatch && /\b(estilo|tema|visual|design|muda|quero|transforma)\b/i.test(instruction)) {
    newThemeSlug = themeMatch.slug;
    changes.push(`Tema atualizado para "${themeMatch.slug}"`);
  }

  // Determine target scope
  const targetCoverOnly = /\b(apenas|s[oó])\s+(a\s+)?capa\b|\bcapa\b/i.test(instruction);
  const targetCard = targetCoverOnly
    ? request.cards[0]
    : request.cards.find((c) => c.id === request.selectedCardId) ?? request.cards[0];

  if (targetCard) {
    allowedIds.add(targetCard.id);
  }

  const nextCards = request.cards.map((card) => {
    if (!targetCard || card.id !== targetCard.id) {
      return card;
    }

    let updated = card;
    const now = new Date().toISOString();

    if (/\b(melhora|destaca|refina|premium)\b/i.test(instruction) && targetCoverOnly) {
      updated = {
        ...updated,
        layoutId: "hero-centered",
        semanticContent: {
          ...updated.semanticContent,
          subtitle:
            updated.semanticContent.subtitle ||
            "Composição refinada com hierarquia clara e impacto visual.",
        },
        updatedAt: now,
      };
      affectedCardIds.add(card.id);
      changes.push("Capa refinada com layout central de destaque");
    }

    if (/\b(reduz|encurta|resume|sintetiza|menos texto)\b/i.test(instruction)) {
      updated = {
        ...updated,
        semanticContent: {
          ...updated.semanticContent,
          subtitle: updated.semanticContent.subtitle
            ? condenseText(updated.semanticContent.subtitle)
            : updated.semanticContent.subtitle,
          bullets: updated.semanticContent.bullets?.slice(0, 3).map(condenseText),
        },
        updatedAt: now,
      };
      affectedCardIds.add(card.id);
      changes.push("Texto condensado preservando os pontos principais");
    }

    if (/\b(colunas?|lado a lado|compara)\b/i.test(instruction)) {
      updated = { ...updated, layoutId: "two-column-compare", updatedAt: now };
      affectedCardIds.add(card.id);
      changes.push("Layout alterado para colunas comparativas");
    } else if (/\b(timeline|linha temporal|cronograma|passos)\b/i.test(instruction)) {
      updated = { ...updated, layoutId: "horizontal-timeline", updatedAt: now };
      affectedCardIds.add(card.id);
      changes.push("Layout alterado para linha temporal");
    } else if (/\b(organiza|melhora esta p[aá]gina|sintese|s[ií]ntese)\b/i.test(instruction) && !targetCoverOnly) {
      updated = { ...updated, layoutId: "synthesis-cards", updatedAt: now };
      affectedCardIds.add(card.id);
      changes.push("Layout reorganizado em cartões de síntese");
    }

    return updated;
  });

  // Deterministic guard ensuring no unintended cards were mutated
  assertPatchWithinScope(request.cards, nextCards, allowedIds);

  if (changes.length === 0) {
    changes.push("Nenhuma alteração estrutural necessária; instrução registada.");
  }

  return {
    summary: changes.join(" · "),
    newThemeSlug,
    cards: nextCards,
    affectedCardIds: [...affectedCardIds],
    newVersion: request.currentVersion + 1,
    createdAt: new Date().toISOString(),
  };
}
