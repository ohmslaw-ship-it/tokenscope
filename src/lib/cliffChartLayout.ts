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

/** Inverse of `cliffXScale` for a pixel x inside the plot band. */
export function cliffTokensFromX(x: number, x0: number, x1: number): number {
  const span = x1 - x0;
  if (span <= 0) return CLIFF_TOKEN_MIN;
  const t = (x - x0) / span;
  const clampedT = Math.min(1, Math.max(0, t));
  const raw = 10 ** (LOG_X_MIN + clampedT * LOG_X_DENOM);
  return cliffRoundTokens(raw);
}

export function cliffRoundTokens(tokens: number): number {
  const clamped = Math.min(
    CLIFF_TOKEN_MAX,
    Math.max(CLIFF_TOKEN_MIN, tokens),
  );
  if (clamped < 100_000) {
    return Math.round(clamped / 1_000) * 1_000;
  }
  return Math.round(clamped / 5_000) * 5_000;
}

export function cliffStepTokens(
  current: number,
  direction: -1 | 1,
  multiplier = 1,
): number {
  const base = current < 100_000 ? 1_000 : 5_000;
  const next = current + direction * base * multiplier;
  return cliffRoundTokens(next);
}

export function cliffPlotBounds(width: number) {
  const m = cliffMarginsFor(width);
  const H = cliffHeightFor(width);
  return {
    height: H,
    x0: m.left,
    x1: width - m.right,
    yTop: m.top,
    yBot: H - m.bottom,
  };
}