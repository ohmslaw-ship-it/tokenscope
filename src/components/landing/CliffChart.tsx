"use client";

import { motion } from "motion/react";
import { useMemo } from "react";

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

const TOKEN_MIN = 1_000;
const TOKEN_MAX = 400_000;

const GROK_THRESHOLD = 200_000;
const OPENAI_THRESHOLD = 272_000;

const Y_MIN = 3_000;
const Y_MAX = 1e8;
const LOG_Y_MIN = Math.log10(Y_MIN);
const LOG_Y_DENOM = Math.log10(Y_MAX) - LOG_Y_MIN;

const WIDE_BREAK = 560;

const MARGINS_WIDE = { left: 92, right: 88, top: 36, bottom: 34 };
const MARGINS_COMPACT = { left: 72, right: 72, top: 32, bottom: 30 };
const H_WIDE = 400;
const H_1600 = 480;
const H_2200 = 520;
const H_COMPACT = 300;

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

function marginsFor(width: number) {
  return width >= WIDE_BREAK ? MARGINS_WIDE : MARGINS_COMPACT;
}

function heightFor(width: number) {
  if (width >= 1000) return H_2200;
  if (width >= 900) return H_1600;
  return width >= WIDE_BREAK ? H_WIDE : H_COMPACT;
}

function xScale(tokens: number, x0: number, x1: number): number {
  return x0 + ((tokens - TOKEN_MIN) / (TOKEN_MAX - TOKEN_MIN)) * (x1 - x0);
}

/** Log cost → SVG y. t=0 (Y_MIN) → yBot; t=1 (Y_MAX) → yTop. */
function yScale(cost: number, yTop: number, yBot: number): number {
  const clamped = Math.min(Y_MAX, Math.max(Y_MIN, cost));
  const t = (Math.log10(clamped) - LOG_Y_MIN) / LOG_Y_DENOM;
  return yBot - t * (yBot - yTop);
}

/*
 * Sanity (wide margins): yTop=36, yBot=366
 * ₹3,000 → y=366; ₹10 crore → y=36
 * ₹1 lakh → y≈254.9; Sol 120K → y≈143.2; Sol 400K → y≈83.5
 */

function pathFromSeries(
  series: SamplePoint[],
  x0: number,
  x1: number,
  yTop: number,
  yBot: number,
): string {
  const parts: string[] = [];
  series.forEach((pt, idx) => {
    const x = xScale(pt.tokens, x0, x1);
    const y = yScale(pt.cost, yTop, yBot);
    parts.push(`${idx === 0 ? "M" : "L"} ${x} ${y}`);
  });
  return parts.join(" ");
}

function hasCliffLine(id: string): boolean {
  return Boolean(getModelById(id).longContext);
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
};

const lineDrawTransition = {
  duration: 0.9,
  ease: MOTION_EASE,
} as const;

function computeLabelYs(
  ids: string[],
  seriesById: Map<string, SamplePoint[]>,
  labelFontSize: number,
  yTop: number,
  yBot: number,
): Map<string, { endY: number; labelY: number }> {
  const gap = labelFontSize + 6;
  const entries = ids.map((id) => {
    const series = seriesById.get(id)!;
    const last = series[series.length - 1]!;
    const endY = yScale(last.cost, yTop, yBot);
    return { id, endY, order: ids.indexOf(id) };
  });

  const sorted = [...entries].sort((a, b) => {
    if (a.endY !== b.endY) return a.endY - b.endY;
    return a.order - b.order;
  });

  const labelY = new Map<string, number>();
  let prev = -Infinity;
  for (const { id, endY } of sorted) {
    let y = endY;
    if (y < prev + gap) y = prev + gap;
    labelY.set(id, y);
    prev = y;
  }

  const lastEntry = sorted[sorted.length - 1]!;
  const overflow = labelY.get(lastEntry.id)! - (yBot + 4);
  if (overflow > 0) {
    for (const id of ids) {
      labelY.set(id, labelY.get(id)! - overflow);
    }
    for (let i = sorted.length - 1; i > 0; i -= 1) {
      const belowId = sorted[i]!.id;
      const aboveId = sorted[i - 1]!.id;
      const belowY = labelY.get(belowId)!;
      const aboveY = labelY.get(aboveId)!;
      if (aboveY + gap > belowY) {
        labelY.set(aboveId, belowY - gap);
      }
    }
  }

  const firstEntry = sorted[0]!;
  const underTop = yTop - 8 - labelY.get(firstEntry.id)!;
  if (underTop > 0) {
    for (const id of ids) {
      labelY.set(id, labelY.get(id)! + underTop);
    }
  }

  const out = new Map<string, { endY: number; labelY: number }>();
  for (const { id, endY } of entries) {
    out.set(id, { endY, labelY: labelY.get(id)! });
  }
  return out;
}

export function CliffChart({
  width,
  tokens,
  selectedId,
  hoverId,
  onHover,
  onSelect,
  drawLines = true,
  reducedMotion = false,
}: CliffChartProps) {
  const lineComplete = reducedMotion || drawLines;

  const seriesById = useMemo(() => {
    const map = new Map<string, SamplePoint[]>();
    for (const id of MODEL_IDS) {
      map.set(id, sampleSeries(getModelById(id)));
    }
    return map;
  }, []);

  const wide = width >= WIDE_BREAK;
  const H = heightFor(width);
  const m = marginsFor(width);
  const x0 = m.left;
  const x1 = width - m.right;
  const yTop = m.top;
  const yBot = H - m.bottom;
  const fontSize = width >= 1000 ? 15 : width >= 900 ? 14 : wide ? 13 : 12;
  const labelFontSize = fontSize;
  const activeId = hoverId ?? selectedId;

  const selectedModel = getModelById(selectedId);
  const selectedCost = monthlyCostInr(
    selectedModel,
    tokens,
    DEFAULT_REPLY_TOKENS,
    DEFAULT_REQUESTS_PER_DAY,
  );
  const markerX = xScale(tokens, x0, x1);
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

  const labelsById = useMemo(
    () =>
      computeLabelYs(MODEL_IDS, seriesById, labelFontSize, yTop, yBot),
    [seriesById, labelFontSize, yTop, yBot],
  );

  const dimAll = hoverId !== null;

  return (
    <svg
      width={width}
      height={H}
      role="img"
      aria-label="Monthly cost against prompt length for six models, log scale"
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
            <line
              x1={x}
              x2={x}
              y1={yTop}
              y2={yBot}
              className="cl-threshold"
            />
            <text
              x={x}
              y={yTop - 12}
              className="cl-threshold-label"
              fontSize={fontSize}
              textAnchor="middle"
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
            onPointerEnter={() => onHover(id)}
            onPointerLeave={() => onHover(null)}
            onClick={() => onSelect(id)}
          />
        );
      })}

      <line
        x1={markerX}
        x2={markerX}
        y1={yTop}
        y2={yBot}
        className="cl-marker"
      />

      <circle cx={markerX} cy={selectedY} r={5} className="cl-dot" />

      <g aria-hidden>
        {MODEL_IDS.map((id) => {
          const { endY, labelY } = labelsById.get(id)!;
          const moved = Math.abs(labelY - endY) > 2;
          const labelX = moved ? x1 + 14 : x1 + 8;
          return (
            <g key={`label-${id}`}>
              {moved ? (
                <polyline
                  points={`${x1 + 2},${endY} ${x1 + 7},${endY} ${x1 + 12},${labelY}`}
                  className="cl-leader"
                  data-dim={dimAll && id !== hoverId ? "" : undefined}
                />
              ) : null}
              <text
                x={labelX}
                y={labelY}
                className="cl-end-label"
                fontSize={labelFontSize}
                textAnchor="start"
                dominantBaseline="middle"
                data-active={id === activeId ? "" : undefined}
                data-dim={dimAll && id !== hoverId ? "" : undefined}
                onPointerEnter={() => onHover(id)}
                onPointerLeave={() => onHover(null)}
                onClick={() => onSelect(id)}
              >
                {MODEL_SHORT_LABEL[id]}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}