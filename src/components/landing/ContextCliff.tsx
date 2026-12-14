"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { motion, MotionConfig } from "motion/react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type ReactNode,
} from "react";

import { Container } from "@/components/landing/Container";
import { getModelById, type ModelDefinition } from "@/data/models";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import {
  DEFAULT_REPLY_TOKENS,
  DEFAULT_REQUESTS_PER_DAY,
  monthlyCostInr,
} from "@/lib/cost";
import { HERO_MODEL_IDS } from "@/lib/heroBill";

const MODEL_IDS: string[] = [...HERO_MODEL_IDS];

const SHORT_LABEL: Record<string, string> = {
  "gpt-6.3-astra": "Astra",
  "claude-opus-5-5": "Opus 5.5",
  "gpt-6.2-sol": "Sol",
  "grok-4.7": "Grok 4.7",
  "gemini-4-hydrogen": "Hydrogen",
  "gpt-6-luna": "Luna",
};

const INR_FORMAT = {
  style: "currency" as const,
  currency: "INR",
  maximumFractionDigits: 0,
};

const FLOW_TIMING = {
  transformTiming: { duration: 200, easing: "ease-out" as const },
  spinTiming: { duration: 200, easing: "ease-out" as const },
};

const LINE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const TOKEN_MIN = 1_000;
const TOKEN_MAX = 400_000;
const TOKEN_STEP = 1_000;
const DEFAULT_TOKENS = 120_000;
const DEFAULT_SELECTED = "gpt-6.2-sol";

const GROK_THRESHOLD = 200_000;
const OPENAI_THRESHOLD = 272_000;

const Y_DOMAIN_MIN = 1_000;
const Y_DOMAIN_MAX = 10 ** 8;

const WIDE_BREAK = 560;

const MARGINS_WIDE = { left: 92, right: 88, top: 36, bottom: 34 };
const MARGINS_COMPACT = { left: 72, right: 12, top: 32, bottom: 30 };
const H_WIDE = 400;
const H_COMPACT = 300;

const gridVariants = {
  hidden: {},
  shown: {
    transition: { staggerChildren: 0.06 },
  },
};

const panelVariants = {
  hidden: { opacity: 0, y: 8 },
  shown: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4 },
  },
};

const lineDrawVariants = {
  hidden: { pathLength: 0 },
  shown: {
    pathLength: 1,
    transition: { duration: 0.8, ease: LINE_EASE },
  },
};

const fadeDelayedVariants = {
  hidden: { opacity: 0 },
  shown: {
    opacity: 1,
    transition: { duration: 0.3, delay: 0.5 },
  },
};

const svgMotionVariants = {
  hidden: {},
  shown: {
    transition: { staggerChildren: 0.04, delayChildren: 0 },
  },
};

type SamplePoint = { tokens: number; cost: number };

function Rupees({ value }: { value: number }) {
  const str = new Intl.NumberFormat("en-IN", INR_FORMAT).format(value);
  const nodes: ReactNode[] = [];
  let i = 0;
  if (str.startsWith("₹")) {
    nodes.push(
      <span key="rs" className="cl-rs">
        ₹
      </span>,
    );
    i = 1;
    while (i < str.length && str[i] === " ") i += 1;
  }
  const rest = str.slice(i);
  rest.split(/(,)/).forEach((chunk, idx) => {
    if (chunk === ",") {
      nodes.push(
        <span key={`cm-${idx}`} className="cl-cm">
          ,
        </span>,
      );
    } else if (chunk) {
      nodes.push(chunk);
    }
  });
  return <>{nodes}</>;
}

function tokenSamples(model: ModelDefinition): number[] {
  const points: number[] = [TOKEN_MIN];
  for (let t = 5_000; t < TOKEN_MAX; t += 4_000) {
    points.push(t);
  }
  points.push(TOKEN_MAX);

  const lc = model.longContext;
  if (!lc) return points;

  const threshold = lc.thresholdInput;
  const filtered = points.filter(
    (p) => p <= threshold - 4_000 || p >= threshold + 4_000,
  );
  const withCliff = [...filtered, threshold, threshold + 1].sort(
    (a, b) => a - b,
  );
  const deduped: number[] = [];
  for (const p of withCliff) {
    if (deduped.length === 0 || deduped[deduped.length - 1] !== p) {
      deduped.push(p);
    }
  }
  return deduped;
}

function sampleSeries(model: ModelDefinition): SamplePoint[] {
  return tokenSamples(model).map((tokens) => ({
    tokens,
    cost: monthlyCostInr(
      model,
      tokens,
      DEFAULT_REPLY_TOKENS,
      DEFAULT_REQUESTS_PER_DAY,
    ),
  }));
}

function thresholdLabelK(threshold: number): string {
  return `${Math.round(threshold / 1_000)}K`;
}

function cliffMultiplierLabel(lc: NonNullable<ModelDefinition["longContext"]>) {
  return `input ×${lc.inputMultiplier} · reply ×${lc.outputMultiplier}`;
}

function buildSays(
  model: ModelDefinition,
  tokens: number,
  shortName: string,
): { text: string; emphasis: boolean } {
  const lc = model.longContext;
  if (!lc) {
    return {
      text: `${shortName} charges the same rate at any length.`,
      emphasis: false,
    };
  }
  const T = thresholdLabelK(lc.thresholdInput);
  if (tokens <= lc.thresholdInput) {
    return {
      text: `${shortName}'s price per token jumps at ${T}.`,
      emphasis: false,
    };
  }
  if (lc.inputMultiplier === 2 && lc.outputMultiplier === 2) {
    return {
      text: `Past ${T}, ${shortName}'s input and reply prices both double.`,
      emphasis: true,
    };
  }
  const inputPart =
    lc.inputMultiplier === 2
      ? "input price doubles"
      : `input price is ${lc.inputMultiplier}×`;
  const replyPart =
    lc.outputMultiplier === 1.5
      ? "replies cost 1.5× more"
      : `replies cost ${lc.outputMultiplier}× more`;
  return {
    text: `Past ${T}, ${shortName}'s ${inputPart} and ${replyPart}.`,
    emphasis: true,
  };
}

function hasCliffLine(id: string): boolean {
  const model = getModelById(id);
  return Boolean(model.longContext);
}

function marginsFor(width: number) {
  return width >= WIDE_BREAK ? MARGINS_WIDE : MARGINS_COMPACT;
}

function heightFor(width: number) {
  return width >= WIDE_BREAK ? H_WIDE : H_COMPACT;
}

function xScale(tokens: number, x0: number, x1: number): number {
  return x0 + ((tokens - TOKEN_MIN) / (TOKEN_MAX - TOKEN_MIN)) * (x1 - x0);
}

function yScale(cost: number, yTop: number, yBot: number): number {
  const clamped = Math.min(Y_DOMAIN_MAX, Math.max(Y_DOMAIN_MIN, cost));
  const log = Math.log10(clamped);
  const t = (log - 3) / 5;
  return yBot + (1 - t) * (yTop - yBot);
}

function pathFromSeries(
  series: SamplePoint[],
  width: number,
  height: number,
): string {
  const m = marginsFor(width);
  const x0 = m.left;
  const x1 = width - m.right;
  const yTop = m.top;
  const yBot = height - m.bottom;

  const parts: string[] = [];
  series.forEach((pt, idx) => {
    const x = xScale(pt.tokens, x0, x1);
    const y = yScale(pt.cost, yTop, yBot);
    parts.push(`${idx === 0 ? "M" : "L"} ${x} ${y}`);
  });
  return parts.join(" ");
}

function costAtTokens(model: ModelDefinition, tokens: number): number {
  return monthlyCostInr(
    model,
    tokens,
    DEFAULT_REPLY_TOKENS,
    DEFAULT_REQUESTS_PER_DAY,
  );
}

function decollideEndLabels(
  entries: { id: string; naturalY: number }[],
): { id: string; y: number; naturalY: number }[] {
  const sorted = [...entries].sort((a, b) => a.naturalY - b.naturalY);
  const out: { id: string; y: number; naturalY: number }[] = [];
  for (const item of sorted) {
    const prevY = out.length ? out[out.length - 1].y : -Infinity;
    const y = Math.max(item.naturalY, prevY + 18);
    out.push({ id: item.id, y, naturalY: item.naturalY });
  }
  return out;
}

export function ContextCliff() {
  const reduced = usePrefersReducedMotion();
  const [tokens, setTokens] = useState(DEFAULT_TOKENS);
  const [selectedId, setSelectedId] = useState(DEFAULT_SELECTED);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [plotWidth, setPlotWidth] = useState(720);
  const plotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = plotRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 0) setPlotWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const seriesById = useMemo(() => {
    const map = new Map<string, SamplePoint[]>();
    for (const id of MODEL_IDS) {
      map.set(id, sampleSeries(getModelById(id)));
    }
    return map;
  }, []);

  const selectedModel = useMemo(
    () => getModelById(selectedId),
    [selectedId],
  );
  const selectedShort = SHORT_LABEL[selectedId] ?? selectedModel.name;
  const selectedCost = useMemo(
    () => costAtTokens(selectedModel, tokens),
    [selectedModel, tokens],
  );
  const says = useMemo(
    () => buildSays(selectedModel, tokens, selectedShort),
    [selectedModel, tokens, selectedShort],
  );

  const wide = plotWidth >= WIDE_BREAK;
  const H = heightFor(plotWidth);
  const m = marginsFor(plotWidth);
  const x0 = m.left;
  const x1 = plotWidth - m.right;
  const yTop = m.top;
  const yBot = H - m.bottom;
  const fontSize = wide ? 13 : 12;

  const markerX = xScale(tokens, x0, x1);
  const selectedY = yScale(selectedCost, yTop, yBot);

  const drawOrder = useMemo(() => {
    const rest = MODEL_IDS.filter((id) => id !== selectedId);
    return [...rest, selectedId];
  }, [selectedId]);

  const endLabels = useMemo(() => {
    if (!wide) return [];
    const natural = MODEL_IDS.map((id) => {
      const series = seriesById.get(id)!;
      const last = series[series.length - 1];
      return {
        id,
        naturalY: yScale(last.cost, yTop, yBot),
      };
    });
    return decollideEndLabels(natural);
  }, [seriesById, wide, yTop, yBot]);

  const cliffAnnotation = useMemo(() => {
    const lc = selectedModel.longContext;
    if (!lc) return null;
    const series = seriesById.get(selectedId)!;
    const atT = series.find((p) => p.tokens === lc.thresholdInput);
    const atT1 = series.find((p) => p.tokens === lc.thresholdInput + 1);
    if (!atT || !atT1) return null;
    const x = xScale(lc.thresholdInput, x0, x1);
    const y0 = yScale(atT.cost, yTop, yBot);
    const y1 = yScale(atT1.cost, yTop, yBot);
    const midY = (y0 + y1) / 2;
    const label = cliffMultiplierLabel(lc);
    const flip = !wide && x + 6 + label.length * 7 > x1;
    return { x, midY, label, flip };
  }, [selectedModel, selectedId, seriesById, x0, x1, yTop, yBot, wide]);

  const onSliderChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    setTokens(Number(e.target.value));
  }, []);

  const ariaTokenText = `${Math.round(tokens / 1_000)}K tokens`;

  const requestsPerMonth = (DEFAULT_REQUESTS_PER_DAY * 30).toLocaleString(
    "en-IN",
  );

  return (
    <MotionConfig reducedMotion="user">
      <noscript>
        <style>
          {`.cl-line{stroke-dasharray:none!important;stroke-dashoffset:0!important}`}
        </style>
      </noscript>
      <section id="cliff" className="cl-band">
        <Container>
          <h2 className="cl-h2">Long prompts hit a cliff</h2>
          <p className="cl-lede">
            Some models charge more per token once a prompt passes a set length.
            Drag to see where the bill jumps.
          </p>

          <motion.div
            className="cl-grid"
            initial={reduced ? false : "hidden"}
            whileInView={reduced ? undefined : "shown"}
            viewport={{ once: true, amount: 0.3 }}
            variants={gridVariants}
          >
            <motion.div className="cl-read" variants={panelVariants}>
              <NumberFlowGroup>
                <div className="cl-len-label">Prompt length</div>
                <div className="cl-len">
                  <NumberFlow
                    value={Math.round(tokens / 1_000)}
                    suffix="K"
                    locales="en-IN"
                    animated={!reduced}
                    className="font-mono text-fg"
                    {...FLOW_TIMING}
                  />
                  <span className="cl-len-suffix"> tokens</span>
                </div>

                <div className="cl-who">
                  Monthly bill,{" "}
                  <span className="cl-who-name">{selectedShort}</span>
                </div>
                <NumberFlow
                  value={selectedCost}
                  locales="en-IN"
                  format={INR_FORMAT}
                  animated={!reduced}
                  className="cl-fig font-mono"
                  {...FLOW_TIMING}
                />
              </NumberFlowGroup>
              <p
                className="cl-says"
                data-emphasis={says.emphasis ? "" : undefined}
              >
                {says.text}
              </p>
            </motion.div>

            <motion.div
              className="cl-plot"
              ref={plotRef}
              variants={panelVariants}
              style={
                {
                  "--cl-l": `${m.left}px`,
                  "--cl-r": `${m.right}px`,
                } as CSSProperties
              }
            >
              <svg
                width={plotWidth}
                height={H}
                role="img"
                aria-label="Monthly cost against prompt length for six models, log scale"
                className="cl-svg"
              >
                <motion.g variants={svgMotionVariants}>
                {([3, 4, 5, 6, 7, 8] as const).map((exp) => {
                  const value = 10 ** exp;
                  const y = yScale(value, yTop, yBot);
                  const label =
                    exp === 3
                      ? "₹1,000"
                      : exp === 4
                        ? "₹10,000"
                        : exp === 5
                          ? "₹1 lakh"
                          : exp === 6
                            ? "₹10 lakh"
                            : exp === 7
                              ? "₹1 crore"
                              : "₹10 crore";
                  return (
                    <g key={exp} aria-hidden>
                      <line
                        x1={x0}
                        x2={x1}
                        y1={y + 0.5}
                        y2={y + 0.5}
                        className="cl-grid-line"
                        shapeRendering="crispEdges"
                      />
                      <text
                        x={x0 - 12}
                        y={y + 4}
                        className="cl-y-tick"
                        fontSize={fontSize}
                        textAnchor="end"
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}

                {[1, 100, 200, 300, 400].map((k) => {
                  const tok = k * 1_000;
                  return (
                    <text
                      key={k}
                      x={xScale(tok, x0, x1)}
                      y={yBot + 22}
                      className="cl-x-tick"
                      fontSize={fontSize}
                      textAnchor="middle"
                      aria-hidden
                    >
                      {k === 1 ? "1K" : `${k}K`}
                    </text>
                  );
                })}

                {[GROK_THRESHOLD, OPENAI_THRESHOLD].map((thr) => {
                  const x = xScale(thr, x0, x1);
                  const isGrok = thr === GROK_THRESHOLD;
                  const label = wide
                    ? isGrok
                      ? "200K · Grok"
                      : "272K · OpenAI"
                    : isGrok
                      ? "200K"
                      : "272K";
                  return (
                    <g key={thr} aria-hidden>
                      <motion.line
                        x1={x}
                        x2={x}
                        y1={yTop}
                        y2={yBot}
                        className="cl-threshold"
                        variants={fadeDelayedVariants}
                      />
                      <motion.text
                        x={x}
                        y={yTop - 12}
                        className="cl-threshold-label"
                        fontSize={fontSize}
                        textAnchor="middle"
                        variants={fadeDelayedVariants}
                      >
                        {label}
                      </motion.text>
                    </g>
                  );
                })}

                {drawOrder.map((id) => {
                  const series = seriesById.get(id)!;
                  const d = pathFromSeries(series, plotWidth, H);
                  const cliff = hasCliffLine(id);
                  const selected = id === selectedId;
                  const hovered = hoverId === id && !selected;
                  return (
                    <g key={id}>
                      <path
                        d={d}
                        className="cl-hit"
                        onPointerEnter={() => setHoverId(id)}
                        onPointerLeave={() =>
                          setHoverId((h) => (h === id ? null : h))
                        }
                        onClick={() => setSelectedId(id)}
                      />
                      <motion.path
                        d={d}
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={
                          cliff ? "cl-line cl-line--cliff" : "cl-line cl-line--flat"
                        }
                        data-selected={selected ? "" : undefined}
                        data-hover={hovered ? "" : undefined}
                        variants={lineDrawVariants}
                      />
                    </g>
                  );
                })}

                <motion.line
                  x1={markerX}
                  x2={markerX}
                  y1={yTop}
                  y2={yBot}
                  className="cl-marker"
                  variants={fadeDelayedVariants}
                />

                <motion.circle
                  cx={markerX}
                  cy={selectedY}
                  r={5}
                  className="cl-dot"
                  variants={fadeDelayedVariants}
                />

                {cliffAnnotation ? (
                  <motion.text
                    x={
                      cliffAnnotation.flip
                        ? cliffAnnotation.x - 6
                        : cliffAnnotation.x + 6
                    }
                    y={cliffAnnotation.midY}
                    className="cl-cliff-label"
                    fontSize={fontSize}
                    dominantBaseline="middle"
                    textAnchor={cliffAnnotation.flip ? "end" : "start"}
                    variants={fadeDelayedVariants}
                  >
                    {cliffAnnotation.label}
                  </motion.text>
                ) : null}

                {endLabels.map(({ id, y, naturalY }) => {
                  const displaced = Math.abs(y - naturalY) > 6;
                  return (
                    <g key={`label-${id}`} aria-hidden>
                      {displaced ? (
                        <motion.line
                          x1={x1}
                          y1={naturalY}
                          x2={x1 + 8}
                          y2={y - 4}
                          className="cl-connector"
                          variants={fadeDelayedVariants}
                        />
                      ) : null}
                      <motion.text
                        x={x1 + 12}
                        y={y}
                        className="cl-end-label"
                        fontSize={13}
                        dominantBaseline="middle"
                        data-selected={id === selectedId ? "" : undefined}
                        variants={fadeDelayedVariants}
                        onClick={() => setSelectedId(id)}
                      >
                        {SHORT_LABEL[id]}
                      </motion.text>
                    </g>
                  );
                })}
                </motion.g>
              </svg>

              <div className="cl-slider">
                <input
                  type="range"
                  className="cl-range"
                  min={TOKEN_MIN}
                  max={TOKEN_MAX}
                  step={TOKEN_STEP}
                  value={tokens}
                  onChange={onSliderChange}
                  aria-label="Prompt length in tokens"
                  aria-valuetext={ariaTokenText}
                />
              </div>
            </motion.div>

            <motion.div
              className="cl-list"
              variants={panelVariants}
              role="group"
              aria-label="Model"
            >
              {MODEL_IDS.map((id) => {
                const model = getModelById(id);
                const cliff = Boolean(model.longContext);
                const pressed = id === selectedId;
                const monthly = costAtTokens(model, tokens);
                return (
                  <button
                    key={id}
                    type="button"
                    className="cl-item"
                    aria-pressed={pressed}
                    data-pressed={pressed ? "" : undefined}
                    onClick={() => setSelectedId(id)}
                  >
                    <span
                      className={
                        pressed
                          ? "cl-swatch cl-swatch--selected"
                          : cliff
                            ? "cl-swatch cl-swatch--cliff"
                            : "cl-swatch cl-swatch--flat"
                      }
                      aria-hidden
                    />
                    <span className="cl-item-name">{SHORT_LABEL[id]}</span>
                    <span className="cl-item-inr font-mono tabular-nums">
                      <Rupees value={monthly} />
                    </span>
                  </button>
                );
              })}
            </motion.div>
          </motion.div>

          <Link href="/app" className="cl-more">
            Try your own prompt →
          </Link>

          <div className="cl-notes">
            <p>
              Monthly bill at {requestsPerMonth} requests a month,{" "}
              {DEFAULT_REPLY_TOKENS}-token replies. Each gridline is 10× the one
              below.
            </p>
            <p>
              Opus 5.5 reads about 30% low: Anthropic&apos;s tokenizer counts
              more tokens than this estimate, so its line would sit slightly
              higher.
            </p>
          </div>
        </Container>
      </section>
    </MotionConfig>
  );
}