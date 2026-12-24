"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";

import { AppBillBar } from "@/components/app/AppBillBar";
import type { ModelDefinition } from "@/data/models";
import { costFlowLocale, type CostCurrency } from "@/lib/cost";
import type { BillResult } from "@/lib/heroBill";

const formatCount = (value: number) =>
  new Intl.NumberFormat("en-IN").format(value);

type AppCostSummaryProps = {
  model: ModelDefinition;
  monthlyValue: number;
  currency: CostCurrency;
  requestsPerDay: number;
  animated: boolean;
  changeKind: "model" | "text";
  bill: BillResult;
  showPriceNote?: boolean;
  className?: string;
};

export function AppCostSummary({
  model,
  monthlyValue,
  currency,
  requestsPerDay,
  animated,
  changeKind,
  bill,
  showPriceNote = true,
  className = "",
}: AppCostSummaryProps) {
  const locale = costFlowLocale(currency);
  const moneyFormat = {
    style: "currency" as const,
    currency,
    maximumFractionDigits: 0,
  };
  const dayLabel = formatCount(requestsPerDay);

  return (
    <div className={`ap-results-hero ${className}`.trim()}>
      <NumberFlowGroup>
        <NumberFlow
          value={monthlyValue}
          locales={locale}
          format={moneyFormat}
          animated={animated}
          className="ap-monthly-fig tabular-nums text-fg"
        />
      </NumberFlowGroup>
      <p className="ap-monthly-sub">
        per month on <strong className="font-medium text-fg">{model.name}</strong>{" "}
        at <strong className="font-medium text-fg">{dayLabel}</strong> requests a
        day
      </p>
      <AppBillBar
        bill={bill}
        currency={currency}
        animated={animated}
        changeKind={changeKind}
        showPriceNote={showPriceNote}
        className="mt-6"
      />
    </div>
  );
}