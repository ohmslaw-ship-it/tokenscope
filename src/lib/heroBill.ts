import {
  FX_INR_PER_USD,
  PRICES_AS_OF,
  getModelById,
  type ModelDefinition,
} from "@/data/models";
import {
  effectivePricesPerM,
  inputSectionShare,
  monthlyCostInr,
  monthlyUSD,
  requestCostParts,
  usdToInr,
} from "@/lib/cost";

export { FX_INR_PER_USD, PRICES_AS_OF };

export const HERO_MODEL_IDS = [
  "gpt-6.3-astra",
  "claude-opus-5-5",
  "gpt-6.2-sol",
  "grok-4.7",
  "gemini-4-hydrogen",
  "gpt-6-luna",
] as const;

export type BillCounts = {
  system: number;
  examples: number;
  user: number;
  input: number;
};

export type BillPart = { usd: number; inr: number };

export type BillResult = {
  total: number;
  parts: {
    system: BillPart;
    examples: BillPart;
    user: BillPart;
    reply: BillPart;
  };
  replyShare: number;
};

function partMonthlyUsd(
  model: ModelDefinition,
  sectionTokens: number,
  inputTokens: number,
  replyTokens: number,
  requestsPerDay: number,
): number {
  const p = requestCostParts(model, inputTokens, replyTokens);
  const share = inputSectionShare(p, sectionTokens, inputTokens);
  return monthlyUSD(p.totalUsd * share, requestsPerDay);
}

export function billFor(
  model: ModelDefinition,
  counts: BillCounts,
  replyTokens: number,
  requestsPerDay: number,
): BillResult {
  const { input } = counts;
  const p = requestCostParts(model, input, replyTokens);

  const systemUsd = partMonthlyUsd(
    model,
    counts.system,
    input,
    replyTokens,
    requestsPerDay,
  );
  const examplesUsd = partMonthlyUsd(
    model,
    counts.examples,
    input,
    replyTokens,
    requestsPerDay,
  );
  const userUsd = partMonthlyUsd(
    model,
    counts.user,
    input,
    replyTokens,
    requestsPerDay,
  );
  const replyUsd = monthlyUSD(p.outputUsd, requestsPerDay);

  const toPart = (usd: number): BillPart => ({
    usd,
    inr: Math.round(usdToInr(usd)),
  });

  return {
    total: monthlyCostInr(model, input, replyTokens, requestsPerDay),
    parts: {
      system: toPart(systemUsd),
      examples: toPart(examplesUsd),
      user: toPart(userUsd),
      reply: toPart(replyUsd),
    },
    replyShare: p.replyShare,
  };
}

export function scaleMaxUsd(
  counts: BillCounts,
  replyTokens: number,
  requestsPerDay: number,
): number {
  const astra = getModelById("gpt-6.3-astra");
  const p = requestCostParts(astra, counts.input, replyTokens);
  const inputUsd = monthlyUSD(p.inputUsd, requestsPerDay);
  const replyUsd = monthlyUSD(p.outputUsd, requestsPerDay);
  return inputUsd + replyUsd;
}

export function tokenCostInr(
  model: ModelDefinition,
  kind: "input" | "output",
  n: number,
  inputTokens: number,
  requestsPerDay: number,
): number {
  const { input, output } = effectivePricesPerM(model, inputTokens);
  const price = kind === "input" ? input : output;
  const perRequest = (price * n) / 1_000_000;
  return usdToInr(monthlyUSD(perRequest, requestsPerDay));
}

export function formatTokenCost(inr: number, n: number): string {
  let value: string;
  if (inr < 0.05) {
    value = "<₹0.1";
  } else if (inr < 10) {
    value = `₹${inr.toFixed(1)}`;
  } else {
    value = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Math.round(inr));
  }
  const suffix = `${value}/mo`;
  if (n > 1) {
    return `${n} tokens · ${suffix}`;
  }
  return suffix;
}
