import { z } from "zod";

export const uuidSchema = z.string().uuid();

export const workspaceRoleSchema = z.enum(["owner", "admin", "editor", "viewer"]);
export type WorkspaceRole = z.infer<typeof workspaceRoleSchema>;

export const planTierSchema = z.enum(["free", "pro", "business", "enterprise"]);
export type PlanTier = z.infer<typeof planTierSchema>;

export const projectTypeSchema = z.enum([
  "presentation",
  "document",
  "website",
  "social",
  "visual",
]);
export type ProjectType = z.infer<typeof projectTypeSchema>;

export const projectStatusSchema = z.enum([
  "draft",
  "generating",
  "ready",
  "archived",
]);
export type ProjectStatus = z.infer<typeof projectStatusSchema>;

export const aspectRatioSchema = z.enum([
  "16:9",
  "4:3",
  "A4",
  "Letter",
  "1:1",
  "4:5",
  "9:16",
  "responsive",
]);
export type AspectRatio = z.infer<typeof aspectRatioSchema>;

export const cardTypeSchema = z.enum([
  "cover",
  "section",
  "content",
  "comparison",
  "timeline",
  "chart",
  "metrics",
  "quote",
  "cta",
  "diagram",
  "summary",
]);
export type CardType = z.infer<typeof cardTypeSchema>;

export const themeTokensSchema = z.object({
  colors: z.object({
    primary: z.string().min(4),
    secondary: z.string().min(4),
    background: z.string().min(4),
    surface: z.string().min(4),
    text: z.string().min(4),
    mutedText: z.string().min(4),
    accent: z.string().min(4),
  }),
  typography: z.object({
    headingFont: z.string().min(1),
    bodyFont: z.string().min(1),
    scaleRatio: z.number().min(1.05).max(1.6),
  }),
  spacing: z.object({
    unitPx: z.number().int().min(4).max(16),
    radiusPx: z.number().int().min(0).max(32),
  }),
  imageStyle: z.string().min(1),
});
export type ThemeTokens = z.infer<typeof themeTokensSchema>;

export const semanticContentSchema = z.object({
  title: z.string().max(240).optional(),
  subtitle: z.string().max(400).optional(),
  body: z.string().max(100000).optional(),
  bullets: z.array(z.string().max(500)).max(20).optional(),
  metrics: z
    .array(
      z.object({
        label: z.string().max(80),
        value: z.string().max(40),
        delta: z.string().max(40).optional(),
      })
    )
    .max(12)
    .optional(),
  notes: z.string().max(2000).optional(),
  sourceRefs: z.array(z.string().max(300)).max(30).optional(),
});
export type SemanticContent = z.infer<typeof semanticContentSchema>;

export const cardSchema = z.object({
  id: uuidSchema,
  projectId: uuidSchema,
  orderIndex: z.number().int().min(0),
  cardType: cardTypeSchema,
  layoutId: z.string().min(1).max(80),
  semanticContent: semanticContentSchema,
  styleOverrides: z.record(z.unknown()).default({}),
  schemaVersion: z.number().int().min(1).default(1),
  updatedAt: z.string().datetime(),
});
export type Card = z.infer<typeof cardSchema>;

export const createWorkspaceInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug deve conter apenas letras minúsculas, números e hífens"),
});
export type CreateWorkspaceInput = z.infer<typeof createWorkspaceInputSchema>;

export const createProjectInputSchema = z.object({
  workspaceId: uuidSchema,
  title: z.string().trim().min(2).max(160),
  type: projectTypeSchema,
  themeId: uuidSchema.optional(),
  aspectRatio: aspectRatioSchema.optional(),
  prompt: z.string().trim().max(4000).optional(),
});
export type CreateProjectInput = z.infer<typeof createProjectInputSchema>;

export const generationJobStatusSchema = z.enum([
  "pending",
  "planning",
  "generating_content",
  "composing_layout",
  "resolving_assets",
  "validating",
  "completed",
  "partial",
  "failed",
  "cancelled",
]);
export type GenerationJobStatus = z.infer<typeof generationJobStatusSchema>;

export const exportFormatSchema = z.enum(["pdf", "pptx", "png", "jpeg", "html", "svg"]);
export type ExportFormat = z.infer<typeof exportFormatSchema>;

export const publicationVisibilitySchema = z.enum([
  "private",
  "unlisted_link",
  "password_protected",
  "workspace_only",
]);
export type PublicationVisibility = z.infer<typeof publicationVisibilitySchema>;
