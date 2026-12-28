"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from "react";

import { Container } from "@/components/landing/Container";
import { getModelById, type ModelDefinition } from "@/data/models";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { billFor, HERO_MODEL_IDS, type BillResult } from "@/lib/heroBill";
import type { HeroField, HeroPreset } from "@/lib/heroPreset";
import { MOTION_EASE } from "@/lib/motionEase";
import { barSegTransition, flowTimingDefault } from "@/lib/numberFlowTiming";
import {
  setSelectedModelId,
  useSelectedModelId,
} from "@/lib/selectedModelStore";

/** HERO_MODEL_IDS with Hydrogen before Grok (Hydrogen costs more per month). */
const ROW_ORDER: string[] = [
  HERO_MODEL_IDS[0],
  HERO_MODEL_IDS[1],
  HERO_MODEL_IDS[2],
  HERO_MODEL_IDS[4],
  HERO_MODEL_IDS[3],
  HERO_MODEL_IDS[5],
];

const PART_KEYS = ["system", "examples", "user", "reply"] as const;
type PartKey = (typeof PART_KEYS)[number];

const PART_LABEL: Record<PartKey, string> = {
  system: "System",
  examples: "Examples",
  user: "User",
  reply: "Reply",
};

const SEG_CLASS: Record<PartKey, string> = {
  system: "rk-seg--sys",
  examples: "rk-seg--ex",
  user: "rk-seg--usr",
  reply: "rk-seg--rep",
};

const INR_FORMAT = {
  style: "currency" as const,
  currency: "INR",
  maximumFractionDigits: 0,
};

const INR_TEXT = new Intl.NumberFormat("en-IN", INR_FORMAT);

const ROW_FADE_DURATION = 0.4;
const ROW_FADE_STAGGER = 0.06;
const SEG_GROW_DURATION = 0.6;

type RowData = {
  id: string;
  model: ModelDefinition;
  bill: BillResult;
  /** This model's monthly bill as a share of Astra's, 0–100. Sets the bar length. */
  ofAstraPct: number;
};

function presetCounts(fields: HeroField[]) {
  let system = 0;
  let examples = 0;
  let user = 0;
  for (const field of fields) {
    const n = field.tiles.reduce((sum, tile) => sum + tile.n, 0);
    if (field.group === "system") system += n;
    else if (field.group === "examples") examples += n;
    else if (field.group === "user") user += n;
  }
  return { system, examples, user, input: system + examples + user };
}

function billUsd(bill: BillResult) {
  return (
    bill.parts.system.usd +
    bill.parts.examples.usd +
    bill.parts.user.usd +
    bill.parts.reply.usd
  );
}

type TipState = { x: number; y: number; below: boolean; text: string } | null;

function Row({
  row,
  pressed,
  reduced,
  onSelect,
  rowIndex,
  barsRevealed,
  segmentsRevealed,
}: {
  row: RowData;
  pressed: boolean;
  reduced: boolean;
  onSelect: () => void;
  rowIndex: number;
  barsRevealed: boolean;
  segmentsRevealed: boolean;
}) {
  const fillRef = useRef<HTMLSpanElement>(null);
  const [tight, setTight] = useState(row.ofAstraPct < 5);

  useEffect(() => {
    const el = fillRef.current;
    if (!el) return;
    const update = () => setTight(el.offsetWidth < 40);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [row.ofAstraPct]);

  const widthPct = Math.max(row.ofAstraPct, 0);
  const widthTarget =
    reduced || segmentsRevealed ? `${widthPct}%` : "0%";

  const widthTransition =
    reduced || !barsRevealed
      ? { duration: 0 }
      : {
          duration: SEG_GROW_DURATION,
          ease: MOTION_EASE,
          delay: rowIndex * ROW_FADE_STAGGER + ROW_FADE_DURATION * 0.35,
        };

  const totalDisplay = segmentsRevealed ? row.bill.total : 0;

  const rowTransition = reduced
    ? { duration: 0 }
    : {
        duration: ROW_FADE_DURATION,
        ease: MOTION_EASE,
        delay: rowIndex * ROW_FADE_STAGGER,
      };

  return (
    <motion.button
      type="button"
      className="rk-row"
      data-pressed={pressed ? "" : undefined}
      aria-pressed={pressed}
      onClick={onSelect}
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={
        barsRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }
      }
      transition={rowTransition}
    >
      <span className="rk-model-name">{row.model.name}</span>
      <span className="rk-strip">
        <motion.span
          ref={fillRef}
          className={tight ? "rk-fill rk-fill--tight" : "rk-fill"}
          initial={false}
          animate={{ width: widthTarget }}
          transition={widthTransition}
        >
          {PART_KEYS.map((part) => (
            <motion.span
              key={part}
              className={"rk-seg " + SEG_CLASS[part]}
              data-seg=""
              data-model={row.id}
              data-part={part}
              initial={reduced || segmentsRevealed ? false : { scaleX: 0 }}
              animate={{ scaleX: 1, flexGrow: row.bill.parts[part].usd }}
              style={{ transformOrigin: "left" }}
              transition={{
                scaleX: widthTransition,
                flexGrow: barSegTransition,
              }}
            />
          ))}
        </motion.span>
      </span>
      <span className="rk-amount">
        <NumberFlow
          value={totalDisplay}
          locales="en-IN"
          format={INR_FORMAT}
          animated={!reduced}
          className="rk-total"
          {...flowTimingDefault}
        />
      </span>
    </motion.button>
  );
}

export function WhereMoneyGoes(props: HeroPreset) {
  const reduced = usePrefersReducedMotion();
  const selectedId = useSelectedModelId();
  const [tip, setTip] = useState<TipState>(null);
  const [barsRevealed, setBarsRevealed] = useState(reduced);
  const [segmentsRevealed, setSegmentsRevealed] = useState(reduced);

  useEffect(() => {
    if (reduced || !barsRevealed) return;
    const maxDelay =
      (ROW_ORDER.length - 1) * ROW_FADE_STAGGER +
      ROW_FADE_DURATION * 0.35;
    const timer = window.setTimeout(() => setSegmentsRevealed(true), maxDelay * 1000);
    return () => window.clearTimeout(timer);
  }, [barsRevealed, reduced]);

  const counts = useMemo(() => presetCounts(props.fields), [props.fields]);

  const rows = useMemo<RowData[]>(() => {
    const astraBill = billFor(
      getModelById("gpt-6.3-astra"),
      counts,
      props.replyTokens,
      props.requestsPerDay,
    );
    const astraUsd = billUsd(astraBill);
    return ROW_ORDER.map((id) => {
      const model = getModelById(id);
      const bill = billFor(
        model,
        counts,
        props.replyTokens,
        props.requestsPerDay,
      );
      return {
        id,
        model,
        bill,
        ofAstraPct: astraUsd > 0 ? (billUsd(bill) / astraUsd) * 100 : 0,
      };
    });
  }, [counts, props.replyTokens, props.requestsPerDay]);

  const clearTip = useCallback(() => setTip(null), []);

  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (window.matchMedia("(hover: none)").matches) return;
      const seg = (e.target as HTMLElement).closest("[data-seg]");
      if (!seg) {
        setTip(null);
        return;
      }
      const modelId = seg.getAttribute("data-model");
      const part = seg.getAttribute("data-part") as PartKey | null;
      const row = rows.find((r) => r.id === modelId);
      if (!row || !part || !PART_LABEL[part]) {
        setTip(null);
        return;
      }
      const rect = seg.getBoundingClientRect();
      const gap = 8;
      const below = rect.top - gap < gap;
      const y = below ? rect.bottom + gap : rect.top - gap;
      const pad = 8;
      const x = Math.min(
        Math.max(rect.left + rect.width / 2, pad),
        window.innerWidth - pad,
      );
      setTip({
        x,
        y,
        below,
        text:
          PART_LABEL[part] +
          " · " +
          INR_TEXT.format(row.bill.parts[part].inr) +
          " /mo",
      });
    },
    [rows],
  );

  useEffect(() => {
    window.addEventListener("scroll", clearTip, { passive: true });
    return () => window.removeEventListener("scroll", clearTip);
  }, [clearTip]);

  return (
    <MotionConfig reducedMotion="user">
      <section id="how" className="rk-section">
        <Container>
          <h2 className="rk-h2">Where the money goes</h2>
          <p className="rk-lede">
            The reply is most of the bill, on every model.
          </p>

          <NumberFlowGroup>
            <motion.div
              className="rk-rows"
              onViewportEnter={() => {
                if (!reduced) setBarsRevealed(true);
              }}
              viewport={{ once: true, amount: 0.25 }}
              onPointerMove={onPointerMove}
              onPointerLeave={clearTip}
            >
              {rows.map((row, index) => (
                <Row
                  key={row.id}
                  row={row}
                  pressed={selectedId === row.id}
                  reduced={reduced}
                  onSelect={() => setSelectedModelId(row.id)}
                  rowIndex={index}
                  barsRevealed={barsRevealed}
                  segmentsRevealed={segmentsRevealed}
                />
              ))}
            </motion.div>
          </NumberFlowGroup>

        </Container>
      </section>

      <AnimatePresence>
        {tip ? (
          <motion.div
            className="rk-tip"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.08 }}
            style={{
              left: tip.x,
              top: tip.y,
              transform: "translate(-50%, " + (tip.below ? "0" : "-100%") + ")",
            }}
          >
            {tip.text}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </MotionConfig>
  );
}