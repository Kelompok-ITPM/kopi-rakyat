export type RoastSpectrumKey = "light" | "medium" | "mediumDark" | "dark";

export interface RoastSpectrumProfile {
  step: 1 | 2 | 3 | 4;
  key: RoastSpectrumKey;
  shortLabel: string;
  spectrumLabel: string;
  rawLabel: string;
  segmentFillClass: string;
}

export const ROAST_SPECTRUM_STEPS: readonly {
  step: 1 | 2 | 3 | 4;
  key: RoastSpectrumKey;
  mobileShortLabel: string;
}[] = [
  { step: 1, key: "light", mobileShortLabel: "Light" },
  { step: 2, key: "medium", mobileShortLabel: "Med" },
  { step: 3, key: "mediumDark", mobileShortLabel: "Med-Dark" },
  { step: 4, key: "dark", mobileShortLabel: "Dark" },
] as const;

/**
 * Shared 4-Step Roast Spectrum normalizer used by both ProductCard and
 * the PDP Dark Espresso Roastery Profile Band so roast indicators stay 100% synced.
 */
export function normalizeRoastSpectrum(roastLevel: string): RoastSpectrumProfile {
  const trimmed = roastLevel.trim();
  const normalized = trimmed.toLowerCase();

  if (normalized.includes("light")) {
    return {
      step: 1,
      key: "light",
      shortLabel: "Light",
      spectrumLabel: "Light",
      rawLabel: trimmed || "Light Roast",
      segmentFillClass: "bg-accent",
    };
  }

  if (normalized.includes("medium") && normalized.includes("dark")) {
    return {
      step: 3,
      key: "mediumDark",
      shortLabel: "Med-Dark",
      spectrumLabel: "Medium-Dark",
      rawLabel: trimmed,
      segmentFillClass: "bg-brand",
    };
  }

  if (normalized.includes("medium") && !normalized.includes("dark")) {
    return {
      step: 2,
      key: "medium",
      shortLabel: "Medium",
      spectrumLabel: "Medium",
      rawLabel: trimmed,
      segmentFillClass: "bg-accent",
    };
  }

  if (normalized.includes("dark") && !normalized.includes("medium")) {
    return {
      step: 4,
      key: "dark",
      shortLabel: "Dark",
      spectrumLabel: "Dark",
      rawLabel: trimmed,
      segmentFillClass: "bg-copy-primary",
    };
  }

  const fallbackShort = trimmed.replace(/\s+roast$/i, "").trim();

  return {
    step: 2,
    key: "medium",
    shortLabel: fallbackShort || "Medium",
    spectrumLabel: "Medium",
    rawLabel: trimmed || "Medium",
    segmentFillClass: "bg-accent",
  };
}

/**
 * Formats available pack sizes into a compact range string (e.g. "100gr–1000gr").
 */
export function formatSizeRange(availableSizes: readonly string[]): string | null {
  if (availableSizes.length >= 2) {
    return `${availableSizes[0]}–${availableSizes[availableSizes.length - 1]}`;
  }
  if (availableSizes.length === 1) {
    return availableSizes[0];
  }
  return null;
}

/**
 * Splits a comma-separated tasting notes string into trimmed non-empty notes.
 */
export function parseTastingNotes(rawNotes: string, maxItems?: number): string[] {
  const parsed = rawNotes
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  return typeof maxItems === "number" ? parsed.slice(0, maxItems) : parsed;
}
