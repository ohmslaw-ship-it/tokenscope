"use client";

import { useMemo } from "react";

import type { ModelDefinition } from "@/data/models";
import type { TokenizedSection } from "@/hooks/useTokens";
import { billCountsFromSections } from "@/lib/appBill";
import { displayValueFromMonthlyUsd, type CostCurrency } from "@/lib/cost";
import { billFor, type BillResult } from "@/lib/heroBill";

function billUsdTotal(bill: BillResult): number {
  return (
    bill.parts.system.usd +
    bill.parts.examples.usd +
    bill.parts.user.usd +
    bill.parts.reply.usd
  );
}

export function useAppBill(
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
  const inputTokens = counts.input;

  return { counts, bill, monthlyValue, inputTokens };
}