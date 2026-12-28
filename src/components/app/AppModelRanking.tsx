"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { motion } from "motion/react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";

import { getModelById, type ModelDefinition } from "@/data/models";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { BillCounts } from "@/lib/heroBill";
import { billFor, HERO_MODEL_IDS, type BillResult } from "@/lib/heroBill";
import {
  costFlowLocale,
  displayValueFromMonthlyUsd,
  type CostCurrency,
} from "@/lib/cost";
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

const SEG_CLASS: Record<PartKey, string> = {
  system: "rk-seg--sys",
  examples: "rk-seg--ex",
  user: "rk-seg--usr",
  reply: "rk-seg--rep",
};

const BAR_REVEAL_DURATION = 0.7;
const BAR_REVEAL_STAGGER = 0.06;
const ROW_FADE_DURATION = 0.4;
const ROW_FADE_STAGGER = 0.05;

type RowData = {
  id: string;
  model: ModelDefinition;
  bill: BillResult;
  ofAstraPct: number;
};

function billUsd(bill: BillResult) {
  return (
    bill.parts.system.usd +
    bill.parts.examples.usd +
    bill.parts.user.usd +
    bill.parts.reply.usd
  );
}

function ModelRow({
  row,
  pressed,
  animated,
  currency,
  onSelect,
  rowIndex,
  barsRevealed,
  barsRevealedOnce,
  introReveal,
  reduced,
}: {
  row: RowData;
  pressed: boolean;
  animated: boolean;
  currency: CostCurrency;
  onSelect: () => void;
  rowIndex: number;
  barsRevealed: boolean;
  barsRevealedOnce: MutableRefObject<boolean>;
  introReveal: boolean;
  reduced: boolean;
}) {
  const fillRef = useRef<HTMLSpanElement>(null);
  const [tight, setTight] = useState(row.ofAstraPct < 5);
  const locale = costFlowLocale(currency);
  const moneyFormat = {
    style: "currency" as const,
    currency,
    maximumFractionDigits: 0,
  };
  const widthPct = Math.max(row.ofAstraPct, 0);

  useEffect(() => {
    const el = fillRef.current;
    if (!el) return;
    const update = () => setTight(el.offsetWidth < 40);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [widthPct]);

  const widthTarget = barsRevealed ? `${widthPct}%` : "0%";
  const widthTransition =
    barsRevealedOnce.current
      ? barRowTransition
      : {
          duration: BAR_REVEAL_DURATION,
          ease: MOTION_EASE,
          delay: rowIndex * BAR_REVEAL_STAGGER,
        };

  const totalValue =
    currency === "INR"
      ? row.bill.total
      : displayValueFromMonthlyUsd(billUsd(row.bill), currency);

  const rowFadeTransition =
    introReveal && !reduced
      ? {
          duration: ROW_FADE_DURATION,
          ease: MOTION_EASE,
          delay: rowIndex * ROW_FADE_STAGGER,
        }
      : { duration: 0 };

  return (
    <motion.button
      type="button"
      role="option"
      className="rk-row ap-model-row"
      data-pressed={pressed ? "" : undefined}
      aria-selected={pressed}
      onClick={onSelect}
      initial={
        introReveal && !reduced ? { opacity: 0, y: 6 } : false
      }
      animate={{ opacity: 1, y: 0 }}
      transition={rowFadeTransition}
    >
      <span
        className={
          pressed ? "rk-model-name ap-rk-name text-fg" : "rk-model-name ap-rk-name text-muted"
        }
      >
        {row.model.name}
      </span>
      <span className="rk-strip ap-rk-strip">
        <motion.span
          ref={fillRef}
          className={tight ? "rk-fill rk-fill--tight ap-rk-fill" : "rk-fill ap-rk-fill"}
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
              initial={false}
              animate={{ flexGrow: row.bill.parts[part].usd }}
              transition={barSegTransition}
            />
          ))}
        </motion.span>
      </span>
      <span
        className={
          pressed ? "rk-amount ap-rk-amount text-fg" : "rk-amount ap-rk-amount text-muted"
        }
      >
        <NumberFlow
          value={totalValue}
          locales={locale}
          format={moneyFormat}
          animated={animated}
          className="rk-total ap-rk-total"
          {...flowTimingDefault}
        />
      </span>
    </motion.button>
  );
}

type AppModelRankingProps = {
  counts: BillCounts;
  replyTokens: number;
  requestsPerDay: number;
  currency: CostCurrency;
  animated: boolean;
  /** First results mount: grow bars from zero. */
  introReveal?: boolean;
};

export function AppModelRanking({
  counts,
  replyTokens,
  requestsPerDay,
  currency,
  animated,
  introReveal = false,
}: AppModelRankingProps) {
  const selectedId = useSelectedModelId();
  const reduced = usePrefersReducedMotion();
  const barsRevealedOnce = useRef(!introReveal);
  const [barsRevealed, setBarsRevealed] = useState(!introReveal);

  useEffect(() => {
    if (!introReveal) return;
    const frame = requestAnimationFrame(() => setBarsRevealed(true));
    return () => cancelAnimationFrame(frame);
  }, [introReveal]);

  const rows = useMemo<RowData[]>(() => {
    const astraBill = billFor(
      getModelById("gpt-6.3-astra"),
      counts,
      replyTokens,
      requestsPerDay,
    );
    const astraUsd = billUsd(astraBill);
    return ROW_ORDER.map((id) => {
      const model = getModelById(id);
      const bill = billFor(model, counts, replyTokens, requestsPerDay);
      return {
        id,
        model,
        bill,
        ofAstraPct: astraUsd > 0 ? (billUsd(bill) / astraUsd) * 100 : 0,
      };
    });
  }, [counts, replyTokens, requestsPerDay]);

  return (
    <div className="ap-model-ranking ap-sidebar-section">
      <h2 className="ap-results-heading">Models</h2>
      <NumberFlowGroup>
        <div
          id="ap-model-list"
          className="rk-rows ap-model-rows"
          role="listbox"
          aria-label="Compare monthly cost by model"
        >
          {rows.map((row, index) => (
            <ModelRow
              key={row.id}
              row={row}
              pressed={selectedId === row.id}
              animated={animated}
              currency={currency}
              onSelect={() => setSelectedModelId(row.id)}
              rowIndex={index}
              barsRevealed={barsRevealed}
              barsRevealedOnce={barsRevealedOnce}
              introReveal={introReveal}
              reduced={reduced}
            />
          ))}
        </div>
      </NumberFlowGroup>
    </div>
  );
}