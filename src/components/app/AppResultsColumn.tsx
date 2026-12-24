"use client";

import { useMemo } from "react";

import { AppCostSummary } from "@/components/app/AppCostSummary";
import { AppModelRanking } from "@/components/app/AppModelRanking";
import { InlineEditableNumber } from "@/components/InlineEditableNumber";
import type { ModelDefinition } from "@/data/models";
import type { SectionId } from "@/data/sample";
import type { TokenizedSection } from "@/hooks/useTokens";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { billCountsFromSections } from "@/lib/appBill";
import {
  clampReplyTokens,
  clampRequestsPerDay,
  displayValueFromMonthlyUsd,
  formatCostInteger,
  removedInputMonthlySavingsDisplay,
  type CostCurrency,
} from "@/lib/cost";
import { billFor, type BillResult } from "@/lib/heroBill";
import type { Suggestion } from "@/lib/trim";

function billUsdTotal(bill: BillResult): number {
  return (
    bill.parts.system.usd +
    bill.parts.examples.usd +
    bill.parts.user.usd +
    bill.parts.reply.usd
  );
}

const formatCount = (value: number) =>
  new Intl.NumberFormat("en-IN").format(value);

const formatContextPercent = (used: number, limit: number): string => {
  if (limit <= 0) return "0.0";
  return (Math.round((used / limit) * 1000) / 10).toFixed(1);
};

function trimCopy(suggestion: Suggestion, savings: string): string {
  if (suggestion.kind === "wordy" && suggestion.phrase) {
    return `Cut "${suggestion.phrase}" · save ${savings}/mo`;
  }
  if (suggestion.kind === "repeat") {
    return `Cut a repeated line · save ${savings}/mo`;
  }
  return `Cut this example · save ${savings}/mo`;
}

export type AppResultsSharedProps = {
  sections: TokenizedSection[];
  model: ModelDefinition;
  currency: CostCurrency;
  requestsPerDay: number;
  onRequestsPerDayChange: (value: number) => void;
  replyTokens: number;
  onReplyTokensChange: (value: number) => void;
  suggestions: Suggestion[];
  undoSectionId: SectionId | null;
  onHoverSuggestion: (id: string | null) => void;
  onApply: (suggestion: Suggestion) => void;
  onUndo: () => void;
  changeKind: "model" | "text";
};

export function useAppResultsData(
  sections: TokenizedSection[],
  model: ModelDefinition,
  currency: CostCurrency,
  replyTokens: number,
  requestsPerDay: number,
) {
  const counts = useMemo(
    () => billCountsFromSections(sections),
    [sections],
  );
  const bill = useMemo(
    () => billFor(model, counts, replyTokens, requestsPerDay),
    [model, counts, replyTokens, requestsPerDay],
  );
  const monthlyValue = useMemo(
    () =>
      currency === "INR"
        ? bill.total
        : displayValueFromMonthlyUsd(billUsdTotal(bill), currency),
    [bill, currency],
  );
  return { counts, bill, monthlyValue };
}

type AppResultsColumnProps = AppResultsSharedProps & {
  /** Desktop-only monthly hero (mobile uses AppMobileCostSummary). */
  showHero?: boolean;
};

export function AppMobileCostSummary(
  props: AppResultsSharedProps,
) {
  const reduced = usePrefersReducedMotion();
  const { bill, monthlyValue } = useAppResultsData(
    props.sections,
    props.model,
    props.currency,
    props.replyTokens,
    props.requestsPerDay,
  );

  return (
    <div className="ap-mobile-summary">
      <AppCostSummary
        model={props.model}
        monthlyValue={monthlyValue}
        currency={props.currency}
        requestsPerDay={props.requestsPerDay}
        animated={!reduced}
        changeKind={props.changeKind}
        bill={bill}
        showPriceNote={false}
      />
    </div>
  );
}

export function AppResultsColumn({
  showHero = true,
  sections,
  model,
  currency,
  requestsPerDay,
  onRequestsPerDayChange,
  replyTokens,
  onReplyTokensChange,
  suggestions,
  undoSectionId,
  onHoverSuggestion,
  onApply,
  onUndo,
  changeKind,
}: AppResultsColumnProps) {
  const reduced = usePrefersReducedMotion();
  const animated = !reduced;
  const { counts, bill, monthlyValue } = useAppResultsData(
    sections,
    model,
    currency,
    replyTokens,
    requestsPerDay,
  );
  const inputTokens = counts.input;
  const usedTokens = inputTokens + replyTokens;
  const contextPct = formatContextPercent(usedTokens, model.contextWindow);
  const visibleSuggestions = suggestions.slice(0, 6);

  return (
    <aside className="ap-results">
      {showHero ? (
        <AppCostSummary
          model={model}
          monthlyValue={monthlyValue}
          currency={currency}
          requestsPerDay={requestsPerDay}
          animated={animated}
          changeKind={changeKind}
          bill={bill}
          className="ap-results-desktop-hero"
        />
      ) : null}

      <div className="ap-inputs">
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
          />
        </div>
      </div>

      {visibleSuggestions.length > 0 || undoSectionId ? (
        <div className="ap-trims-block">
          <h2 className="ap-results-heading">Trim suggestions</h2>
          {undoSectionId ? (
            <p className="ap-undo" aria-live="polite">
              Applied ·{" "}
              <button type="button" className="ap-text-btn" onClick={onUndo}>
                Undo
              </button>
            </p>
          ) : null}
          {visibleSuggestions.map((suggestion) => {
            const savingsDisplay = removedInputMonthlySavingsDisplay(
              model,
              inputTokens,
              replyTokens,
              requestsPerDay,
              suggestion.tokensSaved,
              currency,
            );
            if (savingsDisplay <= 0) return null;
            const symbol = currency === "INR" ? "₹" : "$";
            const savings = `${symbol}${formatCostInteger(savingsDisplay, currency)}`;
            return (
              <div
                key={suggestion.id}
                className="ap-trim-row"
                onMouseEnter={() => onHoverSuggestion(suggestion.id)}
                onMouseLeave={() => onHoverSuggestion(null)}
              >
                <p className="ap-trim-text">{trimCopy(suggestion, savings)}</p>
                <button
                  type="button"
                  className="ap-text-btn"
                  onClick={() => onApply(suggestion)}
                >
                  Apply
                </button>
              </div>
            );
          })}
        </div>
      ) : null}

      <AppModelRanking
        counts={counts}
        replyTokens={replyTokens}
        requestsPerDay={requestsPerDay}
        currency={currency}
        animated={animated}
      />

      <p className="ap-context-line">
        {formatCount(usedTokens)} / {formatCount(model.contextWindow)} ·{" "}
        {contextPct}% of context
      </p>
    </aside>
  );
}