"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { motion } from "motion/react";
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

import { MOTION_EASE } from "@/lib/motionEase";

import { CliffChart } from "@/components/landing/CliffChart";
import { Container } from "@/components/landing/Container";
import { getModelById, type ModelDefinition } from "@/data/models";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import {
  DEFAULT_REPLY_TOKENS,
  DEFAULT_REQUESTS_PER_DAY,
  monthlyCostInr,
} from "@/lib/cost";
import { HERO_MODEL_IDS } from "@/lib/heroBill";
import {
  MODEL_SHORT_LABEL,
  setSelectedModelId,
  shortModelLabel,
  useSelectedModelId,
} from "@/lib/selectedModelStore";

const MODEL_IDS: string[] = [...HERO_MODEL_IDS];

const INR_FORMAT = {
  style: "currency" as const,
  currency: "INR",
  maximumFractionDigits: 0,
};

const FLOW_TIMING = {
  transformTiming: { duration: 200, easing: "ease-out" as const },
  spinTiming: { duration: 200, easing: "ease-out" as const },
};

const TOKEN_MIN = 1_000;
const TOKEN_MAX = 400_000;
const TOKEN_STEP = 1_000;
const DEFAULT_TOKENS = 120_000;
const WIDE_BREAK = 560;

const MARGINS_WIDE = { left: 92, right: 88, top: 36, bottom: 34 };
const MARGINS_COMPACT = { left: 72, right: 72, top: 32, bottom: 30 };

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

function thresholdLabelK(threshold: number): string {
  return `${Math.round(threshold / 1_000)}K`;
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

function marginsFor(width: number) {
  return width >= WIDE_BREAK ? MARGINS_WIDE : MARGINS_COMPACT;
}

function costAtTokens(model: ModelDefinition, tokens: number): number {
  return monthlyCostInr(
    model,
    tokens,
    DEFAULT_REPLY_TOKENS,
    DEFAULT_REQUESTS_PER_DAY,
  );
}

export function ContextCliff() {
  const reduced = usePrefersReducedMotion();
  const [tokens, setTokens] = useState(DEFAULT_TOKENS);
  const selectedId = useSelectedModelId();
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

  const selectedModel = useMemo(
    () => getModelById(selectedId),
    [selectedId],
  );
  const selectedShort = shortModelLabel(selectedId);
  const selectedCost = useMemo(
    () => costAtTokens(selectedModel, tokens),
    [selectedModel, tokens],
  );
  const says = useMemo(
    () => buildSays(selectedModel, tokens, selectedShort),
    [selectedModel, tokens, selectedShort],
  );

  const m = marginsFor(plotWidth);

  const onSliderChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    setTokens(Number(e.target.value));
  }, []);

  const ariaTokenText = `${Math.round(tokens / 1_000)}K tokens`;

  const requestsPerMonth = (DEFAULT_REQUESTS_PER_DAY * 30).toLocaleString(
    "en-IN",
  );

  const [linesDrawn, setLinesDrawn] = useState(reduced);

  return (
    <motion.section
      id="cliff"
      className="cl-band"
      initial={reduced ? false : { opacity: 0, y: 16 }}
      whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.5, ease: MOTION_EASE }}
      onViewportEnter={() => {
        if (!reduced) setLinesDrawn(true);
      }}
    >
      <Container>
        <h2 className="cl-h2">Long prompts hit a cliff</h2>
        <p className="cl-lede">
          Some models charge more per token once a prompt passes a set length.
          Drag to see where the bill jumps.
        </p>

        <div className="cl-grid">
          <div className="cl-read">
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
          </div>

          <div
            className="cl-plot"
            ref={plotRef}
            style={
              {
                "--cl-l": `${m.left}px`,
                "--cl-r": `${m.right}px`,
              } as CSSProperties
            }
          >
            <CliffChart
              width={plotWidth}
              tokens={tokens}
              selectedId={selectedId}
              hoverId={hoverId}
              onHover={setHoverId}
              onSelect={setSelectedModelId}
              drawLines={linesDrawn}
              reducedMotion={reduced}
            />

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
          </div>

          <div className="cl-list" role="group" aria-label="Model">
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
                  onClick={() => setSelectedModelId(id)}
                  onPointerEnter={() => setHoverId(id)}
                  onPointerLeave={() => setHoverId(null)}
                  onFocus={() => setHoverId(id)}
                  onBlur={() => setHoverId(null)}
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
                  <span className="cl-item-name">{MODEL_SHORT_LABEL[id]}</span>
                  <span className="cl-item-inr font-mono tabular-nums">
                    <Rupees value={monthly} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="cl-notes">
          <p>
            Monthly bill at {requestsPerMonth} requests a month,{" "}
            {DEFAULT_REPLY_TOKENS}-token replies. From ₹10,000 up, each
            gridline is 10× the one below.
          </p>
          <p>
            Opus 5.5 reads about 30% low: Anthropic&apos;s tokenizer counts
            more tokens than this estimate, so its line would sit slightly
            higher.
          </p>
        </div>
      </Container>
    </motion.section>
  );
}