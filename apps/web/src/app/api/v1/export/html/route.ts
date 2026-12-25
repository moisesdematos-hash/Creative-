import {
  renderDocumentHtml,
  renderPresentationHtml,
  renderSocialCarouselHtml,
  renderWebsiteHtml,
} from "@creative/renderer";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    let html: string;
    if (body.format === "document") html = renderDocumentHtml(body);
    else if (body.format === "website") html = renderWebsiteHtml(body);
    else if (body.format === "social")
      html = renderSocialCarouselHtml({
        ...body,
        presetId: body.socialPresetId ?? "instagram-portrait",
      });
    else html = renderPresentationHtml(body);

    const filename =
      String(body.title ?? "creative")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "creative";

    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}.html"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "html_export_failed" }, { status: 400 });
  }
}
