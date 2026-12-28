"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";

import { AppBillBar } from "@/components/app/AppBillBar";
import { InlineEditableNumber } from "@/components/InlineEditableNumber";
import type { ModelDefinition } from "@/data/models";
import {
  clampReplyTokens,
  clampRequestsPerDay,
  costFlowLocale,
  type CostCurrency,
} from "@/lib/cost";
import type { BillResult } from "@/lib/heroBill";
import { flowTimingDefault } from "@/lib/numberFlowTiming";

const formatCount = (value: number) =>
  new Intl.NumberFormat("en-IN").format(value);

type AppSummaryBandProps = {
  model: ModelDefinition;
  monthlyValue: number;
  currency: CostCurrency;
  requestsPerDay: number;
  onRequestsPerDayChange: (value: number) => void;
  replyTokens: number;
  onReplyTokensChange: (value: number) => void;
  bill: BillResult;
  animated: boolean;
  introGrow?: boolean;
  emptyPrompt?: boolean;
};

export function AppSummaryBand({
  model,
  monthlyValue,
  currency,
  requestsPerDay,
  onRequestsPerDayChange,
  replyTokens,
  onReplyTokensChange,
  bill,
  animated,
  introGrow = false,
  emptyPrompt = false,
}: AppSummaryBandProps) {
  const locale = costFlowLocale(currency);
  const moneyFormat = {
    style: "currency" as const,
    currency,
    maximumFractionDigits: 0,
  };
  const dayLabel = formatCount(requestsPerDay);

  return (
    <section className="ap-summary" aria-label="Monthly cost summary">
      <NumberFlowGroup>
      <div className="ap-summary-top">
        <div className="ap-summary-cost">
            <NumberFlow
              value={monthlyValue}
              locales={locale}
              format={moneyFormat}
              animated={animated}
              className="hx-fig hx-bill ap-monthly-fig font-medium leading-none whitespace-nowrap text-fg"
              {...flowTimingDefault}
            />
          <p className="ap-monthly-sub">
            per month on{" "}
            <strong className="font-medium text-fg">{model.name}</strong> at{" "}
            <strong className="font-medium text-fg">{dayLabel}</strong> requests
            a day
          </p>
        </div>

        <div className="ap-summary-inputs">
          <div className="ap-field">
            <span className="ap-field-label">Requests per day</span>
            <InlineEditableNumber
              value={requestsPerDay}
              onCommit={onRequestsPerDayChange}
              clamp={clampRequestsPerDay}
              format={formatCount}
              ariaLabel="requests per day"
              className="ap-field-value"
              inputClassName="ap-field-input"
              fluid
            />
          </div>
          <div className="ap-field">
            <span className="ap-field-label">Reply length (tokens)</span>
            <InlineEditableNumber
              value={replyTokens}
              onCommit={onReplyTokensChange}
              clamp={clampReplyTokens}
              format={formatCount}
              ariaLabel="reply length in tokens"
              className="ap-field-value"
              inputClassName="ap-field-input"
              fluid
            />
          </div>
        </div>
      </div>

      <div className="ap-summary-bar-wrap">
        <AppBillBar
          bill={bill}
          currency={currency}
          animated={animated}
          grouped={false}
          introGrow={introGrow}
        />
        {emptyPrompt ? (
          <p className="ap-empty-prompt-note">
            With no prompt, the bill is just the reply tokens.
          </p>
        ) : null}
      </div>
      </NumberFlowGroup>
    </section>
  );
}