"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import { useIntroReveal } from "@/hooks/useIntroReveal";

import { CliffChart } from "@/components/landing/CliffChart";
import { Container } from "@/components/landing/Container";
import { getModelById, type ModelDefinition } from "@/data/models";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import {
  CLIFF_TOKEN_MAX,
  CLIFF_TOKEN_MIN,
  cliffStepTokens,
} from "@/lib/cliffChartLayout";
import {
  DEFAULT_REPLY_TOKENS,
  DEFAULT_REQUESTS_PER_DAY,
  monthlyCostInr,
} from "@/lib/cost";
import {
  setSelectedModelId,
  shortModelLabel,
  useSelectedModelId,
} from "@/lib/selectedModelStore";

const INR_FORMAT = {
  style: "currency" as const,
  currency: "INR",
  maximumFractionDigits: 0,
};

const FLOW_TIMING = {
  transformTiming: { duration: 200, easing: "ease-out" as const },
  spinTiming: { duration: 200, easing: "ease-out" as const },
};

const DEFAULT_TOKENS = 120_000;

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

  const tokenK = Math.round(tokens / 1_000);
  const ariaTokenText = `${tokenK}K tokens`;

  const requestsPerMonth = (DEFAULT_REQUESTS_PER_DAY * 30).toLocaleString(
    "en-IN",
  );

  const [linesDrawn, setLinesDrawn] = useState(reduced);
  const [chartInView, setChartInView] = useState(reduced);
  const plotInViewRef = useRef<HTMLDivElement>(null);
  const [scrubActive, setScrubActive] = useState(false);
  const [readoutFlash, setReadoutFlash] = useState(false);
  const prevTokensRef = useRef(tokens);

  useEffect(() => {
    const el = plotInViewRef.current;
    if (!el || reduced) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setChartInView(true);
          setLinesDrawn(true);
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  const readoutLive = useIntroReveal(950, chartInView && linesDrawn && !reduced);
  const markerVisible = useIntroReveal(900, chartInView && linesDrawn && !reduced);

  useEffect(() => {
    const lc = selectedModel.longContext;
    const prev = prevTokensRef.current;
    prevTokensRef.current = tokens;
    if (!lc || reduced) return;
    const threshold = lc.thresholdInput;
    const crossed =
      (prev < threshold && tokens >= threshold) ||
      (prev > threshold && tokens <= threshold);
    if (!crossed) return;
    setReadoutFlash(true);
    const t = window.setTimeout(() => setReadoutFlash(false), 400);
    return () => window.clearTimeout(t);
  }, [tokens, selectedModel, reduced]);

  const displayCost = readoutLive ? selectedCost : 0;
  const chartHoverId = scrubActive ? null : hoverId;

  const onPlotKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      let next: number | null = null;
      const mult = e.shiftKey ? 10 : 1;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        next = cliffStepTokens(tokens, -1, mult);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        next = cliffStepTokens(tokens, 1, mult);
      } else if (e.key === "Home") {
        e.preventDefault();
        next = CLIFF_TOKEN_MIN;
      } else if (e.key === "End") {
        e.preventDefault();
        next = CLIFF_TOKEN_MAX;
      }
      if (next !== null) setTokens(next);
    },
    [tokens],
  );

  return (
    <section id="cliff" className="cl-band">
      <Container>
        <h2 className="cl-h2">Long prompts hit a cliff</h2>
        <p className="cl-lede">
          Some models charge more per token once a prompt passes a set length.
          Drag across the chart to see where the bill jumps.
        </p>

        <NumberFlowGroup>
          <div className="cl-readout">
            <p className="cl-readout-len">
              Prompt length{" "}
              <NumberFlow
                value={tokenK}
                suffix="K"
                locales="en-IN"
                animated={!reduced}
                className="cl-readout-len-num"
                {...FLOW_TIMING}
              />
              <span className="cl-readout-len-suffix"> tokens</span>
            </p>
            <p className="cl-readout-bill">
              <span className="cl-readout-bill-lead">
                Monthly bill on {selectedShort}
              </span>
              <NumberFlow
                value={displayCost}
                locales="en-IN"
                format={INR_FORMAT}
                animated={!reduced}
                className="cl-readout-fig"
                data-flash={readoutFlash ? "" : undefined}
                {...FLOW_TIMING}
              />
            </p>
            <p
              className="cl-says"
              data-emphasis={says.emphasis ? "" : undefined}
            >
              {says.text}
            </p>
          </div>
        </NumberFlowGroup>

        <div
          className={
            scrubActive ? "cl-plot cl-plot--grabbing" : "cl-plot cl-plot--scrub"
          }
          ref={(node) => {
            plotRef.current = node;
            plotInViewRef.current = node;
          }}
          role="slider"
          tabIndex={0}
          aria-label="Prompt length"
          aria-valuemin={CLIFF_TOKEN_MIN}
          aria-valuemax={CLIFF_TOKEN_MAX}
          aria-valuenow={tokens}
          aria-valuetext={ariaTokenText}
          onKeyDown={onPlotKeyDown}
        >
          <CliffChart
            width={plotWidth}
            tokens={tokens}
            selectedId={selectedId}
            hoverId={chartHoverId}
            onHover={setHoverId}
            onSelect={setSelectedModelId}
            drawLines={linesDrawn}
            reducedMotion={reduced}
            markerVisible={markerVisible}
            markerActive={scrubActive}
            onTokensChange={setTokens}
            onScrubActiveChange={setScrubActive}
          />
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
    </section>
  );
}