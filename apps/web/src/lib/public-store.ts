import { createClient } from "@supabase/supabase-js";
import type { Card } from "@creative/core-schema";

export interface PublicLinkEntry {
  slug: string;
  title: string;
  themeSlug: string;
  cards: Card[];
  viewCount: number;
  createdAt: string;
  revokedAt: string | null;
}

const memoryStore = new Map<string, PublicLinkEntry>();
const BUCKET = "creative-exports";

function getServiceSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function createPublicationSlug(title: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 42);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${base || "creative"}-${rand}`;
}

export async function persistPublicLink(entry: PublicLinkEntry): Promise<boolean> {
  memoryStore.set(entry.slug, entry);
  const sb = getServiceSupabase();
  if (!sb) return false;
  try {
    const { error } = await sb.storage
      .from(BUCKET)
      .upload(`public-links/${entry.slug}.json`, JSON.stringify(entry), {
        contentType: "application/json",
        upsert: true,
      });
    return !error;
  } catch {
    return false;
  }
}

export async function loadPublicLink(slug: string): Promise<PublicLinkEntry | null> {
  const mem = memoryStore.get(slug);
  if (mem) return mem;
  const sb = getServiceSupabase();
  if (!sb) return null;
  try {
    const { data, error } = await sb.storage
      .from(BUCKET)
      .download(`public-links/${slug}.json`);
    if (error || !data) return null;
    const text = await data.text();
    const parsed = JSON.parse(text) as PublicLinkEntry;
    memoryStore.set(slug, parsed);
    return parsed;
  } catch {
    return null;
  }
}
