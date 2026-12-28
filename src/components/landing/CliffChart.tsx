"use client";

import { motion } from "motion/react";
import {
  useCallback,
  useMemo,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from "react";

import {
  CLIFF_TOKEN_MAX,
  CLIFF_TOKEN_MIN,
  cliffHeightFor,
  cliffMarginsFor,
  cliffTokensFromX,
  cliffXScale,
} from "@/lib/cliffChartLayout";
import { MOTION_EASE } from "@/lib/motionEase";

import { getModelById, type ModelDefinition } from "@/data/models";
import { MODEL_SHORT_LABEL } from "@/lib/selectedModelStore";
import {
  DEFAULT_REPLY_TOKENS,
  DEFAULT_REQUESTS_PER_DAY,
  monthlyCostInr,
} from "@/lib/cost";
import { HERO_MODEL_IDS } from "@/lib/heroBill";

const MODEL_IDS: string[] = [...HERO_MODEL_IDS];

const TOKEN_MIN = CLIFF_TOKEN_MIN;
const TOKEN_MAX = CLIFF_TOKEN_MAX;

const GROK_THRESHOLD = 200_000;
const OPENAI_THRESHOLD = 272_000;

const LOG_X_MIN = Math.log10(TOKEN_MIN);
const LOG_X_DENOM = Math.log10(TOKEN_MAX) - LOG_X_MIN;

const LOG_SAMPLE_COUNT = 120;

const X_TICKS = [
  { tokens: 1_000, label: "1K" },
  { tokens: 10_000, label: "10K" },
  { tokens: 100_000, label: "100K" },
  { tokens: TOKEN_MAX, label: "400K" },
] as const;

const Y_MIN = 3_000;
const Y_MAX = 1e8;
const LOG_Y_MIN = Math.log10(Y_MIN);
const LOG_Y_DENOM = Math.log10(Y_MAX) - LOG_Y_MIN;

const WIDE_BREAK = 560;

const END_LABEL_LONG = "Opus 5.5  ₹2.2 crore";
const END_LABEL_NAME_ONLY = "Opus 5.5";

const Y_GRID_VALUES = [
  3_000,
  10_000,
  100_000,
  1_000_000,
  10_000_000,
  100_000_000,
] as const;

const Y_GRID_LABELS: Record<number, string> = {
  3_000: "₹3,000",
  10_000: "₹10,000",
  100_000: "₹1 lakh",
  1_000_000: "₹10 lakh",
  10_000_000: "₹1 crore",
  100_000_000: "₹10 crore",
};

type SamplePoint = { tokens: number; cost: number };

function dedupeSorted(points: number[]): number[] {
  const sorted = [...points].sort((a, b) => a - b);
  const deduped: number[] = [];
  for (const p of sorted) {
    if (deduped.length === 0 || deduped[deduped.length - 1] !== p) {
      deduped.push(p);
    }
  }
  return deduped;
}

function logSpacedTokenSamples(): number[] {
  const points: number[] = [];
  const last = LOG_SAMPLE_COUNT - 1;
  for (let i = 0; i < LOG_SAMPLE_COUNT; i += 1) {
    const t = i / last;
    const logTok = LOG_X_MIN + t * LOG_X_DENOM;
    const tok =
      i === 0
        ? TOKEN_MIN
        : i === last
          ? TOKEN_MAX
          : Math.round(10 ** logTok);
    points.push(tok);
  }
  return points;
}

function tokenSamples(model: ModelDefinition): number[] {
  const points = logSpacedTokenSamples();

  const lc = model.longContext;
  if (!lc) return dedupeSorted(points);

  const threshold = lc.thresholdInput;
  const before = Math.max(TOKEN_MIN, threshold - 1);
  const filtered = points.filter(
    (p) =>
      p <= before ||
      p >= threshold + 1 ||
      p === threshold ||
      p === threshold + 1,
  );
  return dedupeSorted([...filtered, before, threshold, threshold + 1]);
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

function labelFontSizeFor(width: number): number {
  if (width >= 1000) return 15;
  if (width >= 900) return 14;
  if (width >= WIDE_BREAK) return 13;
  return 12;
}


/** Log cost → SVG y. t=0 (Y_MIN) → yBot; t=1 (Y_MAX) → yTop. */
function yScale(cost: number, yTop: number, yBot: number): number {
  const clamped = Math.min(Y_MAX, Math.max(Y_MIN, cost));
  const t = (Math.log10(clamped) - LOG_Y_MIN) / LOG_Y_DENOM;
  return yBot - t * (yBot - yTop);
}

function pathFromSeries(
  series: SamplePoint[],
  x0: number,
  x1: number,
  yTop: number,
  yBot: number,
): string {
  const parts: string[] = [];
  series.forEach((pt, idx) => {
    const x = cliffXScale(pt.tokens, x0, x1);
    const y = yScale(pt.cost, yTop, yBot);
    parts.push(`${idx === 0 ? "M" : "L"} ${x} ${y}`);
  });
  return parts.join(" ");
}

function hasCliffLine(id: string): boolean {
  return Boolean(getModelById(id).longContext);
}

/** Same short INR style as the Y-axis lakh/crore labels. */
function formatEndLabelInr(value: number): string {
  if (value >= 10_000_000) {
    const n = value / 10_000_000;
    const text =
      n >= 10 ? String(Math.round(n)) : n.toFixed(1).replace(/\.0$/u, "");
    return `₹${text} crore`;
  }
  if (value >= 100_000) {
    const n = value / 100_000;
    const text =
      n >= 10 ? String(Math.round(n)) : n.toFixed(1).replace(/\.0$/u, "");
    return `₹${text} lakh`;
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function lineEndY(
  id: string,
  seriesById: Map<string, SamplePoint[]>,
  yTop: number,
  yBot: number,
): number {
  const series = seriesById.get(id)!;
  const last = series[series.length - 1]!;
  return yScale(last.cost, yTop, yBot);
}

function costAtTokenMax(id: string): number {
  return monthlyCostInr(
    getModelById(id),
    TOKEN_MAX,
    DEFAULT_REPLY_TOKENS,
    DEFAULT_REQUESTS_PER_DAY,
  );
}

export type CliffChartProps = {
  width: number;
  tokens: number;
  selectedId: string;
  hoverId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  drawLines?: boolean;
  reducedMotion?: boolean;
  markerVisible?: boolean;
  markerActive?: boolean;
  onTokensChange?: (tokens: number) => void;
  onScrubActiveChange?: (active: boolean) => void;
};

const lineDrawTransition = {
  duration: 0.9,
  ease: MOTION_EASE,
} as const;

export function CliffChart({
  width,
  tokens,
  selectedId,
  hoverId,
  onHover,
  onSelect,
  drawLines = true,
  reducedMotion = false,
  markerVisible = true,
  markerActive = false,
  onTokensChange,
  onScrubActiveChange,
}: CliffChartProps) {
  const lineComplete = reducedMotion || drawLines;
  const svgRef = useRef<SVGSVGElement>(null);
  const scrubbingRef = useRef(false);
  const scrubMovedRef = useRef(false);

  const seriesById = useMemo(() => {
    const map = new Map<string, SamplePoint[]>();
    for (const id of MODEL_IDS) {
      map.set(id, sampleSeries(getModelById(id)));
    }
    return map;
  }, []);

  const wide = width >= WIDE_BREAK;
  const H = cliffHeightFor(width);
  const m = cliffMarginsFor(width);
  const x0 = m.left;
  const x1 = width - m.right;
  const yTop = m.top;
  const yBot = H - m.bottom;
  const fontSize = labelFontSizeFor(width);
  const labelFontSize = fontSize;
  const showLabelCost = wide;

  const selectedModel = getModelById(selectedId);
  const markerTokens = Math.min(TOKEN_MAX, Math.max(TOKEN_MIN, tokens));
  const selectedCost = monthlyCostInr(
    selectedModel,
    markerTokens,
    DEFAULT_REPLY_TOKENS,
    DEFAULT_REQUESTS_PER_DAY,
  );
  const markerX = cliffXScale(markerTokens, x0, x1);
  const selectedY = yScale(selectedCost, yTop, yBot);

  const unselectedIds = MODEL_IDS.filter((id) => id !== selectedId);
  const linePaths = useMemo(() => {
    const paths = new Map<string, string>();
    for (const id of MODEL_IDS) {
      const series = seriesById.get(id)!;
      paths.set(id, pathFromSeries(series, x0, x1, yTop, yBot));
    }
    return paths;
  }, [seriesById, x0, x1, yTop, yBot]);

  const dimAll = hoverId !== null;

  const selectedEndY = lineEndY(selectedId, seriesById, yTop, yBot);
  const hoverEndY =
    hoverId && hoverId !== selectedId
      ? lineEndY(hoverId, seriesById, yTop, yBot)
      : null;

  const labelGap = labelFontSize + 4;
  let hoverLabelY = hoverEndY;
  if (
    hoverId &&
    hoverId !== selectedId &&
    hoverEndY !== null &&
    Math.abs(hoverEndY - selectedEndY) < labelGap
  ) {
    hoverLabelY =
      hoverEndY >= selectedEndY
        ? selectedEndY + labelGap
        : selectedEndY - labelGap;
  }

  const labelX = x1 + 8;

  const pickHoverId = useCallback(
    (clientX: number, clientY: number) => {
      const hit = document
        .elementFromPoint(clientX, clientY)
        ?.closest("[data-line-hit]");
      if (!(hit instanceof SVGPathElement)) {
        onHover(null);
        return;
      }
      const id = hit.getAttribute("data-line-hit");
      onHover(id);
    },
    [onHover],
  );

  const applyTokensFromClientX = useCallback(
    (clientX: number) => {
      if (!onTokensChange) return;
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      if (rect.width <= 0) return;
      const x = ((clientX - rect.left) / rect.width) * width;
      onTokensChange(cliffTokensFromX(x, x0, x1));
    },
    [onTokensChange, width, x0, x1],
  );

  const endScrub = useCallback(
    (pointerId: number, target: Element, clientX: number, clientY: number) => {
      if (!scrubbingRef.current) return;
      scrubbingRef.current = false;
      onScrubActiveChange?.(false);
      if (target.hasPointerCapture(pointerId)) {
        target.releasePointerCapture(pointerId);
      }
      if (!scrubMovedRef.current) {
        const hitEl = document
          .elementFromPoint(clientX, clientY)
          ?.closest("[data-line-hit]");
        const id = hitEl?.getAttribute("data-line-hit");
        if (id) onSelect(id);
      }
      scrubMovedRef.current = false;
    },
    [onScrubActiveChange, onSelect],
  );

  const onScrubPointerDown = useCallback(
    (e: ReactPointerEvent<SVGRectElement>) => {
      if (!onTokensChange) return;
      scrubbingRef.current = true;
      scrubMovedRef.current = false;
      onScrubActiveChange?.(true);
      onHover(null);
      e.currentTarget.setPointerCapture(e.pointerId);
      applyTokensFromClientX(e.clientX);
    },
    [applyTokensFromClientX, onHover, onScrubActiveChange, onTokensChange],
  );

  const onScrubPointerMove = useCallback(
    (e: ReactPointerEvent<SVGRectElement>) => {
      if (scrubbingRef.current) {
        scrubMovedRef.current = true;
        applyTokensFromClientX(e.clientX);
        return;
      }
      pickHoverId(e.clientX, e.clientY);
    },
    [applyTokensFromClientX, pickHoverId],
  );

  const onScrubPointerUp = useCallback(
    (e: ReactPointerEvent<SVGRectElement>) => {
      endScrub(e.pointerId, e.currentTarget, e.clientX, e.clientY);
    },
    [endScrub],
  );

  const onScrubPointerCancel = useCallback(
    (e: ReactPointerEvent<SVGRectElement>) => {
      endScrub(e.pointerId, e.currentTarget, e.clientX, e.clientY);
    },
    [endScrub],
  );

  const onScrubPointerLeave = useCallback(
    (e: ReactPointerEvent<SVGRectElement>) => {
      if (scrubbingRef.current) return;
      onHover(null);
    },
    [onHover],
  );

  return (
    <svg
      ref={svgRef}
      width={width}
      height={H}
      aria-hidden
      className="cl-svg"
    >
      {Y_GRID_VALUES.map((value) => {
        const y = yScale(value, yTop, yBot);
        const label = Y_GRID_LABELS[value];
        return (
          <g key={value} aria-hidden>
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

      {X_TICKS.map(({ tokens: tok, label }) => {
        const x = cliffXScale(tok, x0, x1);
        return (
          <g key={label} aria-hidden>
            <line
              x1={x + 0.5}
              x2={x + 0.5}
              y1={yTop}
              y2={yBot}
              className="cl-grid-line"
              shapeRendering="crispEdges"
            />
            <text
              x={x}
              y={yBot + 22}
              className="cl-x-tick"
              fontSize={fontSize}
              textAnchor="middle"
            >
              {label}
            </text>
          </g>
        );
      })}

      {[GROK_THRESHOLD, OPENAI_THRESHOLD].map((thr) => {
        const lineX = cliffXScale(thr, x0, x1);
        const isGrok = thr === GROK_THRESHOLD;
        const label = wide
          ? isGrok
            ? "200K · Grok"
            : "272K · OpenAI"
          : isGrok
            ? "200K"
            : "272K";
        const labelX = isGrok ? lineX - 6 : lineX + 6;
        const textAnchor = isGrok ? "end" : "start";
        return (
          <g key={thr} aria-hidden>
            <line
              x1={lineX}
              x2={lineX}
              y1={yTop}
              y2={yBot}
              className="cl-threshold"
            />
            <text
              x={labelX}
              y={yTop - 12}
              className="cl-threshold-label"
              fontSize={fontSize}
              textAnchor={textAnchor}
            >
              {label}
            </text>
          </g>
        );
      })}

      {unselectedIds.map((id) => {
        const d = linePaths.get(id)!;
        const cliff = hasCliffLine(id);
        return (
          <motion.path
            key={id}
            d={d}
            className={cliff ? "cl-line cl-line--cliff" : "cl-line cl-line--flat"}
            data-dim={dimAll && id !== hoverId ? "" : undefined}
            data-hover={hoverId === id ? "" : undefined}
            initial={false}
            animate={{ pathLength: lineComplete ? 1 : 0 }}
            transition={lineDrawTransition}
          />
        );
      })}

      <motion.path
        d={linePaths.get(selectedId)!}
        className={
          hasCliffLine(selectedId)
            ? "cl-line cl-line--cliff"
            : "cl-line cl-line--flat"
        }
        data-selected=""
        data-dim={dimAll && selectedId !== hoverId ? "" : undefined}
        data-hover={hoverId === selectedId ? "" : undefined}
        initial={false}
        animate={{ pathLength: lineComplete ? 1 : 0 }}
        transition={lineDrawTransition}
      />

      {MODEL_IDS.map((id) => {
        const d = linePaths.get(id)!;
        return (
          <path
            key={`hit-${id}`}
            d={d}
            className="cl-hit"
            data-line-hit={id}
          />
        );
      })}

      <motion.line
        x1={markerX}
        x2={markerX}
        y1={yTop}
        y2={yBot}
        className="cl-marker"
        initial={false}
        animate={{ opacity: reducedMotion || markerVisible ? 1 : 0 }}
        transition={{ duration: 0.35, ease: MOTION_EASE }}
      />

      <motion.circle
        cx={markerX}
        cy={selectedY}
        r={5}
        className="cl-dot"
        initial={false}
        animate={{
          opacity: reducedMotion || markerVisible ? 1 : 0,
          scale: markerActive ? 1.15 : 1,
        }}
        transition={{ duration: 0.15, ease: MOTION_EASE }}
      />

      {reducedMotion || markerVisible ? (
        <rect
          x={markerX - 5}
          y={yBot - 16}
          width={10}
          height={16}
          rx={4}
          className="cl-marker-handle"
          aria-hidden
        />
      ) : null}

      {onTokensChange ? (
        <rect
          x={x0}
          y={yTop}
          width={x1 - x0}
          height={yBot - yTop}
          className="cl-scrub-surface"
          onPointerDown={onScrubPointerDown}
          onPointerMove={onScrubPointerMove}
          onPointerUp={onScrubPointerUp}
          onPointerCancel={onScrubPointerCancel}
          onPointerLeave={onScrubPointerLeave}
        />
      ) : null}

      <g aria-hidden>
        <text
          x={labelX}
          y={selectedEndY}
          className="cl-end-label"
          fontSize={labelFontSize}
          textAnchor="start"
          dominantBaseline="middle"
          data-active=""
          onClick={() => onSelect(selectedId)}
        >
          <tspan>{MODEL_SHORT_LABEL[selectedId]}</tspan>
          {showLabelCost ? (
            <tspan className="cl-end-label-cost">
              {"  "}
              {formatEndLabelInr(costAtTokenMax(selectedId))}
            </tspan>
          ) : null}
        </text>

        {hoverId && hoverId !== selectedId ? (
          <text
            x={labelX}
            y={hoverLabelY ?? hoverEndY ?? selectedEndY}
            className="cl-end-label cl-end-label--peek"
            fontSize={labelFontSize}
            textAnchor="start"
            dominantBaseline="middle"
            data-visible=""
            data-active=""
            onClick={() => onSelect(hoverId)}
          >
            <tspan>{MODEL_SHORT_LABEL[hoverId]}</tspan>
            {showLabelCost ? (
              <tspan className="cl-end-label-cost">
                {"  "}
                {formatEndLabelInr(costAtTokenMax(hoverId))}
              </tspan>
            ) : null}
          </text>
        ) : null}
      </g>
    </svg>
  );
}