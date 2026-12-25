import { NextResponse } from "next/server";
import { loadPublicLink, persistPublicLink } from "@/lib/public-store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const entry = await loadPublicLink(slug);
  if (!entry || entry.revokedAt) {
    return NextResponse.json({ error: "publication_not_found" }, { status: 404 });
  }
  entry.viewCount += 1;
  await persistPublicLink(entry);
  return NextResponse.json({
    publication: {
      slug: entry.slug,
      title: entry.title,
      themeSlug: entry.themeSlug,
      cards: entry.cards,
      viewCount: entry.viewCount,
      createdAt: entry.createdAt,
    },
  });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const entry = await loadPublicLink(slug);
  if (!entry) {
    return NextResponse.json({ error: "publication_not_found" }, { status: 404 });
  }
  entry.revokedAt = new Date().toISOString();
  await persistPublicLink(entry);
  return NextResponse.json({ revoked: true, slug });
}
