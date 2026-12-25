import { cardSchema } from "@creative/core-schema";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createPublicationSlug, persistPublicLink } from "@/lib/public-store";

const publishSchema = z.object({
  title: z.string().trim().min(1).max(160),
  themeSlug: z.string().trim().min(1).max(60).default("minimalista"),
  cards: z.array(cardSchema).min(1).max(100),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = publishSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_error", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const slug = createPublicationSlug(parsed.data.title);
  const entry = {
    slug,
    title: parsed.data.title,
    themeSlug: parsed.data.themeSlug,
    cards: parsed.data.cards,
    viewCount: 0,
    createdAt: new Date().toISOString(),
    revokedAt: null,
  };
  const persistedInSupabase = await persistPublicLink(entry);

  return NextResponse.json(
    {
      slug,
      path: `/p/${slug}`,
      persistedInSupabase,
      createdAt: entry.createdAt,
    },
    { status: 201 }
  );
}
