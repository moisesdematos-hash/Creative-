import type { ExportFormat, PlanTier } from "@creative/core-schema";

/**
 * Governance guard: real payment processing is intentionally disabled
 * until explicitly authorized by the product owner.
 */
export const REAL_BILLING_ENABLED = false as const;

export interface PlanDefinition {
  tier: PlanTier;
  name: string;
  description: string;
  monthlyCreditQuota: number;
  maxProjects: number | null; // null = unlimited
  maxMembers: number | null;
  allowedExportFormats: readonly ExportFormat[];
  premiumThemesAllowed: boolean;
  customBrandKit: boolean;
  orgPolicies: boolean;
}

export const PLAN_DEFINITIONS: Record<PlanTier, PlanDefinition> = {
  free: {
    tier: "free",
    name: "FREE",
    description: "Utilização limitada para experimentar o CREATIVE.",
    monthlyCreditQuota: 100,
    maxProjects: 5,
    maxMembers: 1,
    allowedExportFormats: ["html", "pdf"],
    premiumThemesAllowed: false,
    customBrandKit: false,
    orgPolicies: false,
  },
  pro: {
    tier: "pro",
    name: "PRO",
    description: "Mais projetos, mais créditos, exportação avançada e temas premium.",
    monthlyCreditQuota: 1000,
    maxProjects: 50,
    maxMembers: 3,
    allowedExportFormats: ["html", "pdf", "pptx", "png", "jpeg", "svg"],
    premiumThemesAllowed: true,
    customBrandKit: true,
    orgPolicies: false,
  },
  business: {
    tier: "business",
    name: "BUSINESS",
    description: "Equipas, identidade visual empresarial e gestão centralizada.",
    monthlyCreditQuota: 5000,
    maxProjects: null,
    maxMembers: 25,
    allowedExportFormats: ["html", "pdf", "pptx", "png", "jpeg", "svg"],
    premiumThemesAllowed: true,
    customBrandKit: true,
    orgPolicies: true,
  },
  enterprise: {
    tier: "enterprise",
    name: "ENTERPRISE",
    description: "Administração avançada, políticas organizacionais e controlo de utilização.",
    monthlyCreditQuota: 25000,
    maxProjects: null,
    maxMembers: null,
    allowedExportFormats: ["html", "pdf", "pptx", "png", "jpeg", "svg"],
    premiumThemesAllowed: true,
    customBrandKit: true,
    orgPolicies: true,
  },
};

export interface CreditLedgerEntry {
  workspaceId: string;
  delta: number;
  reason: string;
  jobId?: string;
  createdAt: string;
}

export class QuotaExceededError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QuotaExceededError";
  }
}

export function getPlanDefinition(tier: PlanTier): PlanDefinition {
  return PLAN_DEFINITIONS[tier];
}

export function canCreateProject(tier: PlanTier, currentProjectCount: number): boolean {
  const plan = PLAN_DEFINITIONS[tier];
  if (plan.maxProjects === null) return true;
  return currentProjectCount < plan.maxProjects;
}

export function canExportFormat(tier: PlanTier, format: ExportFormat): boolean {
  return PLAN_DEFINITIONS[tier].allowedExportFormats.includes(format);
}

export function canUseTheme(tier: PlanTier, isPremiumTheme: boolean): boolean {
  if (!isPremiumTheme) return true;
  return PLAN_DEFINITIONS[tier].premiumThemesAllowed;
}

export function calculateCreditBalance(entries: readonly CreditLedgerEntry[]): number {
  return entries.reduce((sum, entry) => sum + entry.delta, 0);
}

export function assertSufficientCredits(
  entries: readonly CreditLedgerEntry[],
  requiredCredits: number
): void {
  const balance = calculateCreditBalance(entries);
  if (requiredCredits > balance) {
    throw new QuotaExceededError(
      `Créditos insuficientes: disponível ${balance}, necessário ${requiredCredits}.`
    );
  }
}

export function createCreditEntry(
  input: Omit<CreditLedgerEntry, "createdAt">
): CreditLedgerEntry {
  return {
    ...input,
    createdAt: new Date().toISOString(),
  };
}
