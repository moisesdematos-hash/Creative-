import { exportPresentationToPptxBuffer } from "@creative/renderer/pptx";
import { validateProjectForExport } from "@creative/renderer";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const report = validateProjectForExport(body);
    if (!report.valid) {
      return NextResponse.json({ error: "export_validation_failed", report }, { status: 422 });
    }
    const buffer = await exportPresentationToPptxBuffer(body);
    const filename =
      String(body.title ?? "creative")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "creative";
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "Content-Disposition": `attachment; filename="${filename}.pptx"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "pptx_export_failed" }, { status: 500 });
  }
}
