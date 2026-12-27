"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";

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

const INTRO_START_DELAY = 0.45;
const INTRO_STAGGER = 0.08;
const INTRO_DURATION = 0.6;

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
  const [introActive, setIntroActive] = useState(introGrow);

  useEffect(() => {
    if (!introGrow) return;
    const lastDelay = INTRO_START_DELAY + (SEGMENT_KEYS.length - 1) * INTRO_STAGGER;
    const t = window.setTimeout(
      () => setIntroActive(false),
      (lastDelay + INTRO_DURATION) * 1000,
    );
    return () => window.clearTimeout(t);
  }, [introGrow]);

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
        <div className="hx-track-fill">
          {SEGMENT_KEYS.map((key, index) => {
            const introTransition = {
              duration: INTRO_DURATION,
              ease: MOTION_EASE,
              delay: INTRO_START_DELAY + index * INTRO_STAGGER,
            };
            const useIntro = introActive && introGrow;
            return (
              <motion.div
                key={key}
                className="hx-seg"
                style={{ background: SEGMENT_VARS[key] }}
                initial={useIntro ? { flexGrow: 0 } : false}
                animate={{ flexGrow: bill.parts[key].usd }}
                transition={useIntro ? introTransition : morphTransition}
              />
            );
          })}
        </div>
      </div>

      <div className="hx-legend">
        {SEGMENT_KEYS.map((key) => (
          <div key={key} className="flex items-center gap-2">
            <span
              className="hx-legend-swatch"
              style={{ background: SEGMENT_VARS[key] }}
              aria-hidden
            />
            <span className="font-medium text-fg">{LEGEND_LABELS[key]}</span>
            <NumberFlow
              value={bill.parts[key].inr}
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
      </div>
    </NumberFlowGroup>
  );
}