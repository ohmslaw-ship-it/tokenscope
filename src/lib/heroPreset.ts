import { encode, decode } from "gpt-tokenizer/encoding/o200k_base";

import { getPresetById } from "@/data/sample";
import { DEFAULT_REQUESTS_PER_DAY } from "@/lib/cost";
import { tilesFromText, type Tile } from "@/lib/tokenTiles";

export type HeroField = {
  id: "system" | "example1" | "example2" | "user";
  group: "system" | "examples" | "user";
  label: string;
  text: string;
  tiles: Tile[];
};

export type HeroPreset = {
  fields: HeroField[];
  replyTokens: number;
  requestsPerDay: number;
};

const preset = getPresetById("support")!;
const system = preset.sections.find((s) => s.id === "system")!;
const example1 = preset.sections.find((s) => s.id === "example1")!;
const example2 = preset.sections.find((s) => s.id === "example2")!;
const user = preset.sections.find((s) => s.id === "user")!;

const fields: HeroField[] = [
  {
    id: "system",
    group: "system",
    label: "System",
    text: system.text,
    tiles: tilesFromText(system.text, encode, decode),
  },
  {
    id: "example1",
    group: "examples",
    label: "Example 1",
    text: example1.text,
    tiles: tilesFromText(example1.text, encode, decode),
  },
  {
    id: "example2",
    group: "examples",
    label: "Example 2",
    text: example2.text,
    tiles: tilesFromText(example2.text, encode, decode),
  },
  {
    id: "user",
    group: "user",
    label: "User",
    text: user.text,
    tiles: tilesFromText(user.text, encode, decode),
  },
];

const HERO_PRESET: HeroPreset = {
  fields,
  replyTokens: preset.replyTokens,
  requestsPerDay: DEFAULT_REQUESTS_PER_DAY,
};

export function getHeroPreset(): HeroPreset {
  return HERO_PRESET;
}