"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { motion, useReducedMotion } from "motion/react";

import { useIntroReveal } from "@/hooks/useIntroReveal";

import {
  FX_INR_PER_USD,
  PRICES_AS_OF,
  type BillResult,
} from "@/lib/heroBill";
import { MOTION_EASE } from "@/lib/motionEase";
import {
  barSegTransition,
  flowTimingModel,
  flowTimingQuick,
} from "@/lib/numberFlowTiming";

const MODEL_EASE: [number, number, number, number] = [0.65, 0, 0.35, 1];

const SEGMENT_KEYS = ["system", "examples", "user", "reply"] as const;

const SEGMENT_VARS: Record<(typeof SEGMENT_KEYS)[number], string> = {
  system: "var(--color-sys)",
  examples: "var(--color-ex)",
  user: "var(--color-usr)",
  reply: "var(--color-rep)",
};

const LEGEND_LABELS: Record<(typeof SEGMENT_KEYS)[number], string> = {
  system: "System",
  examples: "Examples",
  user: "User",
  reply: "Reply",
};

const INR_FORMAT = {
  style: "currency" as const,
  currency: "INR",
  maximumFractionDigits: 0,
};

/** Intro: the whole bar wipes in left to right, so segments appear in order. */
const INTRO_DELAY = 0.3;
const INTRO_DURATION = 0.9;

type BillBarProps = {
  bill: BillResult;
  animated: boolean;
  changeKind: "model" | "text";
  /** First mount only: grow segments from 0 with stagger. */
  introGrow?: boolean;
};

export function BillBar({
  bill,
  animated,
  changeKind,
  introGrow = false,
}: BillBarProps) {
  const reduced = useReducedMotion();
  const wipe = introGrow && !reduced;
  const amountsRevealed = useIntroReveal(
    Math.round(INTRO_DELAY * 1000),
    introGrow && !reduced,
  );

  const morphTransition =
    changeKind === "model"
      ? { duration: 0.6, ease: MODEL_EASE }
      : barSegTransition;

  const flowTiming =
    changeKind === "model" ? flowTimingModel : flowTimingQuick;

  const replyPct = (bill.replyShare * 100).toFixed(1);

  return (
    <NumberFlowGroup>
      <div className="hx-track">
        <motion.div
          className="hx-track-fill"
          initial={wipe ? { clipPath: "inset(0 100% 0 0)" } : false}
          animate={{ clipPath: "inset(0 0% 0 0)" }}
          transition={{ duration: INTRO_DURATION, ease: MOTION_EASE, delay: INTRO_DELAY }}
        >
          {SEGMENT_KEYS.map((key) => (
            <motion.div
              key={key}
              className="hx-seg"
              style={{ background: SEGMENT_VARS[key] }}
              initial={false}
              animate={{ flexGrow: bill.parts[key].usd }}
              transition={morphTransition}
            />
          ))}
        </motion.div>
      </div>

      <motion.div
        className="hx-legend"
        initial={wipe ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35, ease: MOTION_EASE, delay: INTRO_DELAY }}
      >
        {SEGMENT_KEYS.map((key) => (
          <div key={key} className="flex items-center gap-2">
            <span
              className="hx-legend-swatch"
              style={{ background: SEGMENT_VARS[key] }}
              aria-hidden
            />
            <span className="font-medium text-fg">{LEGEND_LABELS[key]}</span>
            <NumberFlow
              value={amountsRevealed ? bill.parts[key].inr : 0}
              locales="en-IN"
              format={INR_FORMAT}
              animated={animated}
              className="ap-money-flow text-fg"
              {...flowTiming}
            />
            {key === "reply" ? (
              <span className="font-medium text-fg"> · {replyPct}%</span>
            ) : null}
          </div>
        ))}
        <p className="hx-price-note ml-auto w-full text-[14px] text-muted min-[901px]:ml-auto min-[901px]:w-auto">
          Prices as of {PRICES_AS_OF} · ₹{FX_INR_PER_USD.toFixed(2)} to the
          dollar
        </p>
      </motion.div>
    </NumberFlowGroup>
  );
}