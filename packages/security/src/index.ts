import type { WorkspaceRole } from "@creative/core-schema";
import { z } from "zod";

export type PermissionAction =
  | "workspace:read"
  | "workspace:manage"
  | "members:manage"
  | "project:read"
  | "project:write"
  | "project:delete"
  | "project:publish"
  | "project:export";

const ROLE_PERMISSIONS: Record<WorkspaceRole, ReadonlySet<PermissionAction>> = {
  owner: new Set([
    "workspace:read",
    "workspace:manage",
    "members:manage",
    "project:read",
    "project:write",
    "project:delete",
    "project:publish",
    "project:export",
  ]),
  admin: new Set([
    "workspace:read",
    "members:manage",
    "project:read",
    "project:write",
    "project:delete",
    "project:publish",
    "project:export",
  ]),
  editor: new Set([
    "workspace:read",
    "project:read",
    "project:write",
    "project:export",
  ]),
  viewer: new Set(["workspace:read", "project:read"]),
};

export function hasPermission(role: WorkspaceRole, action: PermissionAction): boolean {
  return ROLE_PERMISSIONS[role].has(action);
}

const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/markdown",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB

export function validateUploadMetadata(input: {
  filename: string;
  mimeType: string;
  sizeBytes: number;
}): { ok: true; sanitizedFilename: string } | { ok: false; reason: string } {
  if (!ALLOWED_UPLOAD_MIME_TYPES.has(input.mimeType)) {
    return { ok: false, reason: `Tipo MIME não permitido: ${input.mimeType}` };
  }
  if (!Number.isFinite(input.sizeBytes) || input.sizeBytes <= 0 || input.sizeBytes > MAX_UPLOAD_BYTES) {
    return { ok: false, reason: "Tamanho de ficheiro inválido ou acima do limite (25 MB)." };
  }
  const base = input.filename.replace(/^.*[\\/]/, "");
  const sanitized = base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "upload";
  return { ok: true, sanitizedFilename: sanitized };
}

const PRIVATE_HOSTNAME_PATTERNS = [
  /^localhost$/i,
  /\.local$/i,
  /\.internal$/i,
  /^127\./,
  /^10\./,
  /^0\./,
  /^169\.254\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^\[?::1\]?$/,
  /^\[?fc[0-9a-f]{2}:/i,
  /^\[?fd[0-9a-f]{2}:/i,
  /^\[?fe80:/i,
];

export function validateExternalImportUrl(rawUrl: string): { ok: true; url: URL } | { ok: false; reason: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: "URL inválida." };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, reason: "Apenas protocolos HTTP e HTTPS são permitidos." };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: "Credenciais embutidas no URL não são permitidas." };
  }
  const hostname = parsed.hostname.toLowerCase();
  if (PRIVATE_HOSTNAME_PATTERNS.some((pattern) => pattern.test(hostname))) {
    return { ok: false, reason: "Endereços internos ou privados não são permitidos (proteção SSRF)." };
  }
  return { ok: true, url: parsed };
}

export const auditEventSchema = z.object({
  workspaceId: z.string().uuid().nullable(),
  userId: z.string().uuid().nullable(),
  action: z.string().min(2).max(100),
  resourceType: z.string().min(2).max(60),
  resourceId: z.string().max(120).nullable(),
  metadata: z.record(z.unknown()).default({}),
  timestamp: z.string().datetime(),
});
export type AuditEvent = z.infer<typeof auditEventSchema>;

export function buildAuditEvent(
  input: Omit<AuditEvent, "timestamp">
): AuditEvent {
  return auditEventSchema.parse({
    ...input,
    timestamp: new Date().toISOString(),
  });
}
