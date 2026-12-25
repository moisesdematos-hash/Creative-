"use client";

import type { Card } from "@creative/core-schema";
import type { SystemTheme } from "@creative/design-system";

/**
 * Generates a subtle contextual geometric SVG artwork for cover slides.
 */
export function CoverBackdrop({ theme }: { theme: SystemTheme }) {
  const accent = theme.tokens.colors.accent;
  const secondary = theme.tokens.colors.secondary;
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.13]"
      viewBox="0 0 800 450"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id="creative-cover-glow" cx="80%" cy="18%" r="55%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.9" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="creative-cover-glow-2" cx="15%" cy="88%" r="48%">
          <stop offset="0%" stopColor={secondary} stopOpacity="0.7" />
          <stop offset="100%" stopColor={secondary} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="450" fill="url(#creative-cover-glow)" />
      <rect width="800" height="450" fill="url(#creative-cover-glow-2)" />
      <circle cx="670" cy="80" r="110" fill="none" stroke={accent} strokeWidth="1.5" strokeDasharray="6 6" />
      <circle cx="670" cy="80" r="65" fill="none" stroke={secondary} strokeWidth="1" />
      <path d="M 0 380 Q 220 310 440 370 T 800 320" fill="none" stroke={accent} strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Extracts numeric values cleanly from KPI metrics for proportional bar rendering.
 */
function parseNumericMetric(value: string): number {
  const cleaned = value.replace(/[^0-9.,-]/g, "").replace(",", ".");
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

/**
 * Native responsive bar chart rendered from structured card.semanticContent.metrics.
 * Preserves original source labels and values without fabrication.
 */
export function MetricsBarChart({
  metrics,
  theme,
}: {
  metrics: NonNullable<Card["semanticContent"]["metrics"]>;
  theme: SystemTheme;
}) {
  if (metrics.length === 0) return null;
  const nums = metrics.map((m) => parseNumericMetric(m.value));
  const max = Math.max(...nums, 1);

  return (
    <div
      className="mt-5 rounded-xl border p-4"
      style={{
        backgroundColor: theme.tokens.colors.surface,
        borderColor: "rgba(148,163,184,0.22)",
      }}
    >
      <div className="space-y-3">
        {metrics.map((m, idx) => {
          const widthPct = Math.max(8, Math.round((nums[idx]! / max) * 100));
          return (
            <div key={idx} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">{m.label}</span>
                <span className="font-bold" style={{ color: theme.tokens.colors.accent }}>
                  {m.value}
                  {m.delta ? ` · ${m.delta}` : ""}
                </span>
              </div>
              <div
                className="h-2.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: "rgba(148,163,184,0.22)" }}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: theme.tokens.colors.accent,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
