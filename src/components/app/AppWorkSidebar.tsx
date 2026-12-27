"use client";

import NumberFlow from "@number-flow/react";

import { AppModelRanking } from "@/components/app/AppModelRanking";
import type { ModelDefinition } from "@/data/models";
import type { SectionId } from "@/data/sample";
import type { BillCounts } from "@/lib/heroBill";
import {
  removedInputMonthlySavingsDisplay,
  type CostCurrency,
} from "@/lib/cost";
import {
  costFlowLocale,
} from "@/lib/cost";
import { FX_INR_PER_USD, PRICES_AS_OF } from "@/lib/heroBill";
import { flowTimingDefault } from "@/lib/numberFlowTiming";
import type { Suggestion } from "@/lib/trim";

const formatCount = (value: number) =>
  new Intl.NumberFormat("en-IN").format(value);

const formatContextPercent = (used: number, limit: number): string => {
  if (limit <= 0) return "0.0";
  return (Math.round((used / limit) * 1000) / 10).toFixed(1);
};

function trimLead(suggestion: Suggestion): string {
  if (suggestion.kind === "wordy" && suggestion.phrase) {
    return `Cut "${suggestion.phrase}" · save `;
  }
  if (suggestion.kind === "repeat") {
    return "Cut a repeated line · save ";
  }
  return "Cut this example · save ";
}

type AppWorkSidebarProps = {
  model: ModelDefinition;
  currency: CostCurrency;
  counts: BillCounts;
  inputTokens: number;
  replyTokens: number;
  requestsPerDay: number;
  usedTokens: number;
  suggestions: Suggestion[];
  undoSectionId: SectionId | null;
  onHoverSuggestion: (id: string | null) => void;
  onApply: (suggestion: Suggestion) => void;
  onUndo: () => void;
  animated: boolean;
  introReveal?: boolean;
};

export function AppWorkSidebar({
  model,
  currency,
  counts,
  inputTokens,
  replyTokens,
  requestsPerDay,
  usedTokens,
  suggestions,
  undoSectionId,
  onHoverSuggestion,
  onApply,
  onUndo,
  animated,
  introReveal = false,
}: AppWorkSidebarProps) {
  const contextPct = formatContextPercent(usedTokens, model.contextWindow);
  const visibleSuggestions = suggestions.slice(0, 6);
  const showTrims = visibleSuggestions.length > 0 || undoSectionId;

  return (
    <aside className="ap-work-sidebar">
      <AppModelRanking
        counts={counts}
        replyTokens={replyTokens}
        requestsPerDay={requestsPerDay}
        currency={currency}
        animated={animated}
        introReveal={introReveal}
      />

      {showTrims ? (
        <div className="ap-trims-block ap-sidebar-section">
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
            const moneyFormat = {
              style: "currency" as const,
              currency,
              maximumFractionDigits: 0,
            };
            return (
              <div
                key={suggestion.id}
                className="ap-trim-row"
                onMouseEnter={() => onHoverSuggestion(suggestion.id)}
                onMouseLeave={() => onHoverSuggestion(null)}
              >
                <p className="ap-trim-text">
                  {trimLead(suggestion)}
                  <NumberFlow
                    value={savingsDisplay}
                    locales={costFlowLocale(currency)}
                    format={moneyFormat}
                    animated={animated}
                    className="ap-trim-save ap-money-flow"
                    {...flowTimingDefault}
                  />
                  /mo
                </p>
                <button
                  type="button"
                  className="ap-text-btn ap-text-btn--lime"
                  onClick={() => onApply(suggestion)}
                >
                  Apply
                </button>
              </div>
            );
          })}
        </div>
      ) : null}

      <SidebarFoot
        model={model}
        usedTokens={usedTokens}
        contextPct={contextPct}
      />
    </aside>
  );
}

function SidebarFoot({
  model,
  usedTokens,
  contextPct,
}: {
  model: ModelDefinition;
  usedTokens: number;
  contextPct: string;
}) {
  return (
    <div className="ap-sidebar-foot">
      <p className="ap-context-line">
        {formatCount(usedTokens)} / {formatCount(model.contextWindow)} ·{" "}
        {contextPct}% of context
      </p>
      <p className="ap-price-footnote">
        Prices as of {PRICES_AS_OF} · ₹{FX_INR_PER_USD.toFixed(2)} to the dollar
      </p>
    </div>
  );
}