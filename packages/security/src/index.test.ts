import { describe, expect, it } from "vitest";
import {
  buildAuditEvent,
  hasPermission,
  validateExternalImportUrl,
  validateUploadMetadata,
} from "./index.js";

describe("security", () => {
  it("enforces RBAC permissions correctly", () => {
    expect(hasPermission("owner", "workspace:manage")).toBe(true);
    expect(hasPermission("admin", "members:manage")).toBe(true);
    expect(hasPermission("editor", "project:write")).toBe(true);
    expect(hasPermission("editor", "project:delete")).toBe(false);
    expect(hasPermission("viewer", "project:read")).toBe(true);
    expect(hasPermission("viewer", "project:write")).toBe(false);
  });

  it("blocks disallowed upload types and oversized files", () => {
    expect(
      validateUploadMetadata({
        filename: "../../evil.exe",
        mimeType: "application/x-msdownload",
        sizeBytes: 1000,
      }).ok
    ).toBe(false);

    expect(
      validateUploadMetadata({
        filename: "relatorio.pdf",
        mimeType: "application/pdf",
        sizeBytes: 30 * 1024 * 1024,
      }).ok
    ).toBe(false);

    const ok = validateUploadMetadata({
      filename: "../deck final!.pdf",
      mimeType: "application/pdf",
      sizeBytes: 1024,
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.sanitizedFilename).toBe("deck_final_.pdf");
    }
  });

  it("blocks SSRF private/loopback URLs", () => {
    expect(validateExternalImportUrl("http://127.0.0.1:8080/secret").ok).toBe(false);
    expect(validateExternalImportUrl("http://169.254.169.254/latest/meta-data/").ok).toBe(false);
    expect(validateExternalImportUrl("http://localhost:3000").ok).toBe(false);
    expect(validateExternalImportUrl("file:///etc/passwd").ok).toBe(false);
    expect(validateExternalImportUrl("https://example.com/report.pdf").ok).toBe(true);
  });

  it("builds validated audit events", () => {
    const evt = buildAuditEvent({
      workspaceId: null,
      userId: null,
      action: "project.created",
      resourceType: "project",
      resourceId: "123",
      metadata: { type: "presentation" },
    });
    expect(evt.action).toBe("project.created");
  });
});
