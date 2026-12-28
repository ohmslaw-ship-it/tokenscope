export const CLIFF_TOKEN_MIN = 1_000;
export const CLIFF_TOKEN_MAX = 400_000;

const LOG_X_MIN = Math.log10(CLIFF_TOKEN_MIN);
const LOG_X_DENOM = Math.log10(CLIFF_TOKEN_MAX) - LOG_X_MIN;

const WIDE_BREAK = 560;

const MARGINS_WIDE = { left: 92, top: 36, bottom: 34 };
const MARGINS_COMPACT = { left: 72, top: 32, bottom: 30 };

const END_LABEL_LONG = "Opus 5.5  ₹2.2 crore";
const END_LABEL_NAME_ONLY = "Opus 5.5";

const H_DEFAULT = 420;
const H_1600 = 500;
const H_2200 = 560;
const H_COMPACT = 300;

function labelFontSizeFor(width: number): number {
  if (width >= 1000) return 15;
  if (width >= 900) return 14;
  if (width >= WIDE_BREAK) return 13;
  return 12;
}

function endLabelRightMargin(width: number): number {
  const fontSize = labelFontSizeFor(width);
  const text = width >= WIDE_BREAK ? END_LABEL_LONG : END_LABEL_NAME_ONLY;
  return Math.ceil(text.length * fontSize * 0.6 + 16);
}

export function cliffMarginsFor(width: number) {
  const base = width >= WIDE_BREAK ? MARGINS_WIDE : MARGINS_COMPACT;
  return { ...base, right: endLabelRightMargin(width) };
}

export function cliffHeightFor(width: number) {
  if (width >= 1000) return H_2200;
  if (width >= 900) return H_1600;
  return width >= WIDE_BREAK ? H_DEFAULT : H_COMPACT;
}

export function cliffXScale(tokens: number, x0: number, x1: number): number {
  const clamped = Math.min(CLIFF_TOKEN_MAX, Math.max(CLIFF_TOKEN_MIN, tokens));
  const t = (Math.log10(clamped) - LOG_X_MIN) / LOG_X_DENOM;
  return x0 + t * (x1 - x0);
}

export function cliffFillPercent(tokens: number): number {
  const clamped = Math.min(CLIFF_TOKEN_MAX, Math.max(CLIFF_TOKEN_MIN, tokens));
  return ((Math.log10(clamped) - LOG_X_MIN) / LOG_X_DENOM) * 100;
}

/** Selected line / slider fill colour (lime accent). */
export function cliffAccentColor(_selectedId: string): string {
  return "var(--color-rep)";
}