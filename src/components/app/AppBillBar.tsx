"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { motion } from "motion/react";

import {
  FX_INR_PER_USD,
  PRICES_AS_OF,
  type BillResult,
} from "@/lib/heroBill";
import {
  costFlowLocale,
  displayValueFromMonthlyUsd,
  type CostCurrency,
} from "@/lib/cost";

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

type AppBillBarProps = {
  bill: BillResult;
  currency: CostCurrency;
  animated: boolean;
  changeKind: "model" | "text";
  showPriceNote?: boolean;
  className?: string;
};

function partValue(
  partUsd: number,
  currency: CostCurrency,
): number {
  return displayValueFromMonthlyUsd(partUsd, currency);
}

export function AppBillBar({
  bill,
  currency,
  animated,
  changeKind,
  showPriceNote = true,
  className = "",
}: AppBillBarProps) {
  const locale = costFlowLocale(currency);
  const moneyFormat = {
    style: "currency" as const,
    currency,
    maximumFractionDigits: 0,
  };

  const growTransition =
    changeKind === "model"
      ? { duration: 0.6, ease: MODEL_EASE }
      : { duration: 0.2, ease: "easeOut" as const };

  const flowTiming =
    changeKind === "model"
      ? {
          transformTiming: {
            duration: 600,
            easing: "cubic-bezier(0.65, 0, 0.35, 1)",
          },
          spinTiming: {
            duration: 600,
            easing: "cubic-bezier(0.65, 0, 0.35, 1)",
          },
        }
      : {
          transformTiming: { duration: 200, easing: "ease-out" },
          spinTiming: { duration: 200, easing: "ease-out" },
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
              initial={{ flexGrow: bill.parts[key].usd }}
              animate={{ flexGrow: bill.parts[key].usd }}
              transition={growTransition}
            >
              <span className="hx-seg-label">
                <NumberFlow
                  value={partValue(bill.parts[key].usd, currency)}
                  locales={locale}
                  format={moneyFormat}
                  animated={animated}
                  {...flowTiming}
                />
              </span>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="hx-legend ap-bill-legend">
        {SEGMENT_KEYS.map((key) => (
          <div key={key} className="flex items-center gap-2">
            <span
              className="hx-legend-swatch"
              style={{ background: SEGMENT_VARS[key] }}
              aria-hidden
            />
            <span className="font-medium text-fg">{LEGEND_LABELS[key]}</span>
            <NumberFlow
              value={partValue(bill.parts[key].usd, currency)}
              locales={locale}
              format={moneyFormat}
              animated={animated}
              className="tabular-nums text-fg"
              {...flowTiming}
            />
            {key === "reply" ? (
              <span className="font-medium text-fg"> · {replyPct}%</span>
            ) : null}
          </div>
        ))}
        {showPriceNote ? (
          <p className="hx-price-note ap-price-note ml-auto w-full min-[901px]:ml-auto min-[901px]:w-auto">
            Prices as of {PRICES_AS_OF} · ₹{FX_INR_PER_USD.toFixed(2)} to the
            dollar
          </p>
        ) : null}
      </div>
    </NumberFlowGroup>
  );
}