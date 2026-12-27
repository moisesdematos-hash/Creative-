export interface BrandKit {
  brandName: string;
  tagline: string;
  primaryColor: string;
  accentColor: string;
  fontStyle: "modern" | "editorial" | "classic";
  logoUrl?: string;
}

export const BRAND_KIT_STORAGE_KEY = "creative.brandkit.v1";

export const DEFAULT_BRAND_KIT: BrandKit = {
  brandName: "CREATIVE",
  tagline: "Imagine. Create. Transform. Publish.",
  primaryColor: "#0B1220",
  accentColor: "#F97316",
  fontStyle: "modern",
};

export function loadBrandKit(): BrandKit {
  if (typeof window === "undefined") return DEFAULT_BRAND_KIT;
  try {
    const raw = window.localStorage.getItem(BRAND_KIT_STORAGE_KEY);
    if (!raw) return DEFAULT_BRAND_KIT;
    const parsed = JSON.parse(raw) as Partial<BrandKit>;
    return {
      ...DEFAULT_BRAND_KIT,
      ...parsed,
    };
  } catch {
    return DEFAULT_BRAND_KIT;
  }
}

export function saveBrandKit(kit: BrandKit): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BRAND_KIT_STORAGE_KEY, JSON.stringify(kit));
  } catch {
    // ignore storage quota errors
  }
}
