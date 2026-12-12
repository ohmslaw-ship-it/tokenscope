import { encode } from "gpt-tokenizer/encoding/o200k_base";

import { getPresetById } from "@/data/sample";
import { DEFAULT_REQUESTS_PER_DAY } from "@/lib/cost";

export type HeroPreset = {
  systemTokens: number;
  exampleTokens: number;
  userTokens: number;
  replyTokens: number;
  requestsPerDay: number;
};

const preset = getPresetById("support")!;
const system = preset.sections.find((s) => s.id === "system")!;
const example1 = preset.sections.find((s) => s.id === "example1")!;
const example2 = preset.sections.find((s) => s.id === "example2")!;
const user = preset.sections.find((s) => s.id === "user")!;

const systemTokens = encode(system.text).length;
const exampleTokens =
  encode(example1.text).length + encode(example2.text).length;
const userTokens = encode(user.text).length;
const replyTokens = preset.replyTokens;
const requestsPerDay = DEFAULT_REQUESTS_PER_DAY;

const HERO_PRESET: HeroPreset = {
  systemTokens,
  exampleTokens,
  userTokens,
  replyTokens,
  requestsPerDay,
};

export function getHeroPreset(): HeroPreset {
  return HERO_PRESET;
}