"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type PointerEvent,
} from "react";

import { Container } from "@/components/landing/Container";
import { getModelById, type ModelDefinition } from "@/data/models";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { billFor, HERO_MODEL_IDS, type BillResult } from "@/lib/heroBill";
import type { HeroField, HeroPreset } from "@/lib/heroPreset";
import { MOTION_EASE } from "@/lib/motionEase";
import {
  barRowTransition,
  barSegTransition,
  flowTimingDefault,
} from "@/lib/numberFlowTiming";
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

const BAR_REVEAL_DURATION = 0.7;
const BAR_REVEAL_STAGGER = 0.06;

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
  barsRevealedOnce,
}: {
  row: RowData;
  pressed: boolean;
  reduced: boolean;
  onSelect: () => void;
  rowIndex: number;
  barsRevealed: boolean;
  barsRevealedOnce: MutableRefObject<boolean>;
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
  const showBars = reduced || barsRevealed;
  const widthTarget = showBars ? `${widthPct}%` : "0%";

  const widthTransition =
    barsRevealedOnce.current || reduced
      ? barRowTransition
      : {
          duration: BAR_REVEAL_DURATION,
          ease: MOTION_EASE,
          delay: rowIndex * BAR_REVEAL_STAGGER,
        };

  const totalDisplay = showBars ? row.bill.total : 0;

  return (
    <motion.button
      type="button"
      className="rk-row"
      data-pressed={pressed ? "" : undefined}
      aria-pressed={pressed}
      onClick={onSelect}
    >
      <span className="rk-model-name">{row.model.name}</span>
      <span className="rk-strip">
        <motion.span
          ref={fillRef}
          className={tight ? "rk-fill rk-fill--tight" : "rk-fill"}
          initial={false}
          animate={{ width: widthTarget }}
          transition={widthTransition}
          onAnimationComplete={() => {
            if (barsRevealed) barsRevealedOnce.current = true;
          }}
        >
          {PART_KEYS.map((part) => (
            <motion.span
              key={part}
              className={"rk-seg " + SEG_CLASS[part]}
              data-seg=""
              data-model={row.id}
              data-part={part}
              initial={false}
              animate={{ flexGrow: row.bill.parts[part].usd }}
              transition={barSegTransition}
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
  const barsRevealedOnce = useRef(reduced);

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

  const selected = useMemo(
    () => rows.find((r) => r.id === selectedId) ?? rows[2],
    [rows, selectedId],
  );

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
      <motion.section
        id="how"
        className="rk-section"
        initial={reduced ? false : { opacity: 0, y: 16 }}
        whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.5, ease: MOTION_EASE }}
      >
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
                  barsRevealedOnce={barsRevealedOnce}
                />
              ))}
            </motion.div>
          </NumberFlowGroup>

          <p className="rk-breakdown">
            <span className="rk-breakdown-model">{selected.model.name}</span>
            {PART_KEYS.map((part) => (
              <span key={part} className="rk-breakdown-item">
                <span className={"rk-swatch " + SEG_CLASS[part]} aria-hidden />
                <span className="rk-breakdown-part">{PART_LABEL[part]}</span>
                <span className="rk-breakdown-inr font-mono tabular-nums">
                  {INR_TEXT.format(selected.bill.parts[part].inr)}
                </span>
              </span>
            ))}
          </p>
        </Container>
      </motion.section>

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