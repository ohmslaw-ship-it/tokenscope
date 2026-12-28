"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { motion, useReducedMotion } from "motion/react";

import type { BillResult } from "@/lib/heroBill";
import {
  costFlowLocale,
  displayValueFromMonthlyUsd,
  type CostCurrency,
} from "@/lib/cost";
import { MOTION_EASE } from "@/lib/motionEase";
import { barSegTransition, flowTimingDefault } from "@/lib/numberFlowTiming";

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

/** Intro: the whole strip wipes in left to right, so segments appear in order. */
const INTRO_DELAY = 0.2;
const INTRO_DURATION = 0.9;

type AppBillBarProps = {
  bill: BillResult;
  currency: CostCurrency;
  animated: boolean;
  className?: string;
  /** When false, parent owns NumberFlowGroup (summary band). */
  grouped?: boolean;
  introGrow?: boolean;
};

function partValue(partUsd: number, currency: CostCurrency): number {
  return displayValueFromMonthlyUsd(partUsd, currency);
}

export function AppBillBar({
  bill,
  currency,
  animated,
  className = "",
  grouped = true,
  introGrow = false,
}: AppBillBarProps) {
  const locale = costFlowLocale(currency);
  const moneyFormat = {
    style: "currency" as const,
    currency,
    maximumFractionDigits: 0,
  };

  const reduced = useReducedMotion();
  const wipe = introGrow && !reduced;

  const flowTiming = flowTimingDefault;
  const replyPct = (bill.replyShare * 100).toFixed(1);

  const body = (
    <>
      <motion.div
        className={`ap-bill-strip ${className}`.trim()}
        initial={wipe ? { clipPath: "inset(0 100% 0 0)" } : false}
        animate={{ clipPath: "inset(0 0% 0 0)" }}
        transition={{ duration: INTRO_DURATION, ease: MOTION_EASE, delay: INTRO_DELAY }}
      >
        {SEGMENT_KEYS.map((key) => (
          <motion.div
            key={key}
            className="ap-bill-seg"
            style={{ background: SEGMENT_VARS[key] }}
            initial={false}
            animate={{ flexGrow: bill.parts[key].usd }}
            transition={barSegTransition}
          />
        ))}
      </motion.div>

      <motion.div layout={false} className="ap-bill-legend">
        {SEGMENT_KEYS.map((key) => (
          <span key={key} className="ap-bill-legend-item">
            <span
              className="hx-legend-swatch"
              style={{ background: SEGMENT_VARS[key] }}
              aria-hidden
            />
            <span className="ap-bill-legend-label">{LEGEND_LABELS[key]}</span>
            <NumberFlow
              value={partValue(bill.parts[key].usd, currency)}
              locales={locale}
              format={moneyFormat}
              animated={animated}
              className="ap-legend-flow ap-money-flow"
              {...flowTiming}
            />
            {key === "reply" ? (
              <span className="ap-bill-legend-pct"> · {replyPct}%</span>
            ) : null}
          </span>
        ))}
      </motion.div>
    </>
  );

  if (!grouped) return body;
  return <NumberFlowGroup>{body}</NumberFlowGroup>;
}