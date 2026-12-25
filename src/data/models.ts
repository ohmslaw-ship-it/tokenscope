export type TokenizerTier = "exact" | "estimated";

export type LongContextPricing = {
  /** The multipliers apply when input tokens are strictly greater than this (see cost.ts). */
  thresholdInput: number;
  inputMultiplier: number;
  outputMultiplier: number;
};

export type ModelDefinition = {
  id: string;
  name: string;
  tokenizer: TokenizerTier;
  contextWindow: number;
  inputPricePerM: number;
  outputPricePerM: number;
  maxInput?: number;
  longContext?: LongContextPricing;
  priceNote?: string;
  priceNoteShort?: string;
};

/** Prices verified from provider docs on 11 Dec 2026. USD per 1M tokens. */
export const PRICES_AS_OF = "11 Dec 2026";
/** RBI reference rate, 11 Dec 2026. */
export const FX_INR_PER_USD = 92.7;

/** OpenAI: long-context pricing applies above 272K input tokens. */
const openAiLongContext: LongContextPricing = {
  thresholdInput: 272_000,
  inputMultiplier: 2,
  outputMultiplier: 1.5,
};

/** xAI: the tier starts AT 200K input tokens. cost.ts uses a strict ">", so the threshold is 199,999. */
const xaiLongContext: LongContextPricing = {
  thresholdInput: 199_999,
  inputMultiplier: 2,
  outputMultiplier: 2,
};

const claudeTokenizerNote =
  "Anthropic's newer tokenizer counts about 30% more tokens than this estimate, so Claude figures read low.";

export const models: ModelDefinition[] = [
  {
    id: "gpt-6.3-astra",
    name: "GPT-6.3 Astra",
    tokenizer: "estimated",
    contextWindow: 1_050_000,
    maxInput: 922_000,
    inputPricePerM: 8,
    outputPricePerM: 40,
    longContext: openAiLongContext,
  },
  {
    id: "claude-opus-5-5",
    name: "Claude Opus 5.5",
    tokenizer: "estimated",
    contextWindow: 1_000_000,
    inputPricePerM: 4,
    outputPricePerM: 20,
    priceNote: claudeTokenizerNote,
    priceNoteShort: "Reads ~30% low",
  },
  {
    id: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    tokenizer: "estimated",
    contextWindow: 1_048_576,
    inputPricePerM: 4,
    outputPricePerM: 20,
  },
  {
    id: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    tokenizer: "estimated",
    contextWindow: 1_050_000,
    maxInput: 922_000,
    inputPricePerM: 2,
    outputPricePerM: 10,
    longContext: openAiLongContext,
  },
  {
    id: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    tokenizer: "estimated",
    contextWindow: 1_000_000,
    inputPricePerM: 2,
    outputPricePerM: 10,
    priceNote: claudeTokenizerNote,
    priceNoteShort: "Reads ~30% low",
  },
  {
    id: "grok-4.7",
    name: "Grok 4.7",
    tokenizer: "estimated",
    contextWindow: 500_000,
    inputPricePerM: 2,
    outputPricePerM: 6,
    longContext: xaiLongContext,
  },
  {
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    tokenizer: "estimated",
    contextWindow: 1_048_576,
    inputPricePerM: 1.5,
    outputPricePerM: 7.5,
  },
  {
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    tokenizer: "estimated",
    contextWindow: 1_050_000,
    maxInput: 922_000,
    inputPricePerM: 0.1,
    outputPricePerM: 0.5,
    longContext: openAiLongContext,
  },
];

export const defaultModelId = "gpt-6.2-sol";

/** Unknown ids fall back to the default model, not to models[0]. */
export function getModelById(id: string): ModelDefinition {
  return (
    models.find((model) => model.id === id) ??
    models.find((model) => model.id === defaultModelId)!
  );
}