"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { motion } from "motion/react";

import type { BillResult } from "@/lib/heroBill";
import {
  costFlowLocale,
  displayValueFromMonthlyUsd,
  type CostCurrency,
} from "@/lib/cost";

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

type AppBillBarProps = {
  bill: BillResult;
  currency: CostCurrency;
  animated: boolean;
  className?: string;
};

function partValue(partUsd: number, currency: CostCurrency): number {
  return displayValueFromMonthlyUsd(partUsd, currency);
}

export function AppBillBar({
  bill,
  currency,
  animated,
  className = "",
}: AppBillBarProps) {
  const locale = costFlowLocale(currency);
  const moneyFormat = {
    style: "currency" as const,
    currency,
    maximumFractionDigits: 0,
  };

  const segTransition = { duration: 0.3, ease: "easeOut" as const };
  const flowTiming = {
    transformTiming: { duration: 300, easing: "ease-out" },
    spinTiming: { duration: 300, easing: "ease-out" },
  };

  const replyPct = (bill.replyShare * 100).toFixed(1);

  return (
    <NumberFlowGroup>
      <div className={`hx-track ap-bill-track ${className}`.trim()}>
        <div className="hx-track-fill">
          {SEGMENT_KEYS.map((key) => (
            <motion.div
              key={key}
              className="hx-seg"
              style={{ background: SEGMENT_VARS[key] }}
              initial={false}
              animate={{ flexGrow: bill.parts[key].usd }}
              transition={segTransition}
            >
              <span className="hx-seg-label">
                <NumberFlow
                  value={partValue(bill.parts[key].usd, currency)}
                  locales={locale}
                  format={moneyFormat}
                  animated={animated}
                  className="ap-legend-flow ap-money-flow"
                  {...flowTiming}
                />
              </span>
            </motion.div>
          ))}
        </div>
      </div>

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
    </NumberFlowGroup>
  );
}