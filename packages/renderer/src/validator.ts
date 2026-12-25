import type { Card } from "@creative/core-schema";
import { getThemeBySlug, validateThemeContrast } from "@creative/design-system";

export interface ExportValidationReport {
  valid: boolean;
  cardCount: number;
  errors: string[];
  warnings: string[];
  contrastPassed: boolean;
}

export function validateProjectForExport(input: {
  title: string;
  themeSlug: string;
  cards: Card[];
}): ExportValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const theme = getThemeBySlug(input.themeSlug);
  const contrast = validateThemeContrast(theme.tokens);

  if (!input.title.trim()) {
    errors.push("O título do projeto não pode estar vazio.");
  }
  if (input.cards.length === 0) {
    errors.push("O projeto não contém cartões para exportar.");
  }
  if (!contrast.passesWcagAA) {
    warnings.push("O tema selecionado não cumpre integralmente o contraste WCAG AA.");
  }

  for (const [idx, card] of input.cards.entries()) {
    const title = card.semanticContent.title?.trim() ?? "";
    if (!title) {
      warnings.push(`Cartão #${idx + 1} sem título definido.`);
    } else if (title.length > 100) {
      warnings.push(`Cartão #${idx + 1} tem título longo (${title.length} caracteres); risco de corte visual.`);
    }

    const bullets = card.semanticContent.bullets ?? [];
    if (bullets.length > 8) {
      warnings.push(`Cartão #${idx + 1} tem ${bullets.length} pontos; considere dividir em dois cartões.`);
    }
    for (const b of bullets) {
      if (b.length > 220) {
        warnings.push(`Cartão #${idx + 1} contém ponto muito extenso; risco de overflow.`);
        break;
      }
    }
  }

  return {
    valid: errors.length === 0,
    cardCount: input.cards.length,
    errors,
    warnings,
    contrastPassed: contrast.passesWcagAA,
  };
}
