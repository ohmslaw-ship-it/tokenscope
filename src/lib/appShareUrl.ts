import { models } from "@/data/models";
import {
  clampReplyTokens,
  clampRequestsPerDay,
  type CostCurrency,
} from "@/lib/cost";
import type { SectionId } from "@/data/sample";

const SECTION_IDS: SectionId[] = ["system", "example1", "example2", "user"];
const PROMPT_PARAM_MAX_LEN = 6000;

export type AppShareTexts = Record<SectionId, string>;

export type ParsedAppShare = {
  modelId?: string;
  requestsPerDay?: number;
  replyTokens?: number;
  currency?: CostCurrency;
  texts?: AppShareTexts;
};

export type BuildAppShareInput = {
  modelId: string;
  requestsPerDay: number;
  replyTokens: number;
  currency: CostCurrency;
  texts: AppShareTexts;
  origin: string;
};

export type BuildAppShareResult = {
  url: string;
  promptIncluded: boolean;
};

function isKnownModelId(id: string): boolean {
  return models.some((m) => m.id === id);
}

function parseCurrency(value: string | null): CostCurrency | undefined {
  if (value === "INR" || value === "USD") return value;
  return undefined;
}

export function utf8ToBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/u, "");
}

export function base64UrlToUtf8(encoded: string): string | null {
  try {
    const padded = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const pad = padded.length % 4;
    const base64 = pad ? padded + "=".repeat(4 - pad) : padded;
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

function parseTextsFromParam(encoded: string): AppShareTexts | undefined {
  const json = base64UrlToUtf8(encoded);
  if (!json) return undefined;
  try {
    const parsed = JSON.parse(json) as Record<string, unknown>;
    const out = {} as AppShareTexts;
    for (const id of SECTION_IDS) {
      const value = parsed[id];
      if (typeof value !== "string") return undefined;
      out[id] = value;
    }
    return out;
  } catch {
    return undefined;
  }
}

export function parseAppShareParams(search: string): ParsedAppShare | null {
  const params = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search,
  );
  if (
    !params.has("m") &&
    !params.has("r") &&
    !params.has("t") &&
    !params.has("p") &&
    !params.has("c")
  ) {
    return null;
  }

  const out: ParsedAppShare = {};

  const modelId = params.get("m");
  if (modelId && isKnownModelId(modelId)) {
    out.modelId = modelId;
  }

  const r = params.get("r");
  if (r !== null && r !== "") {
    const n = Number(r);
    if (Number.isFinite(n)) out.requestsPerDay = clampRequestsPerDay(n);
  }

  const t = params.get("t");
  if (t !== null && t !== "") {
    const n = Number(t);
    if (Number.isFinite(n)) out.replyTokens = clampReplyTokens(n);
  }

  const currency = parseCurrency(params.get("c"));
  if (currency) out.currency = currency;

  const p = params.get("p");
  if (p) {
    const texts = parseTextsFromParam(p);
    if (texts) out.texts = texts;
  }

  return out;
}

export function buildAppShareUrl(input: BuildAppShareInput): BuildAppShareResult {
  const params = new URLSearchParams();
  params.set("m", input.modelId);
  params.set("r", String(input.requestsPerDay));
  params.set("t", String(input.replyTokens));
  if (input.currency !== "INR") {
    params.set("c", input.currency);
  }

  const json = JSON.stringify(input.texts);
  const encoded = utf8ToBase64Url(json);
  let promptIncluded = true;
  if (encoded.length <= PROMPT_PARAM_MAX_LEN) {
    params.set("p", encoded);
  } else {
    promptIncluded = false;
  }

  const url = `${input.origin.replace(/\/$/u, "")}/app?${params.toString()}`;
  return { url, promptIncluded };
}