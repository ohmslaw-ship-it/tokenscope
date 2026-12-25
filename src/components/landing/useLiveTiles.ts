"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import type { HeroField } from "@/lib/heroPreset";
import { tilesFromText, type Tile } from "@/lib/tokenTiles";

type EncodeDecode = {
  encode: (s: string) => number[];
  decode: (ids: number[]) => string;
};

type FieldId = HeroField["id"];

function initialTexts(fields: HeroField[]): Record<FieldId, string> {
  return Object.fromEntries(fields.map((f) => [f.id, f.text])) as Record<
    FieldId,
    string
  >;
}

function sumTiles(tiles: Tile[]): number {
  return tiles.reduce((sum, tile) => sum + tile.n, 0);
}

function tilesForField(
  id: FieldId,
  text: string,
  ready: boolean,
  codec: EncodeDecode | null,
  presetTiles: Record<FieldId, Tile[]>,
): Tile[] {
  if (!ready || !codec) {
    return presetTiles[id];
  }
  return tilesFromText(text, codec.encode, codec.decode);
}

export function useLiveTiles(fields: HeroField[]) {
  const presetTexts = useMemo(() => initialTexts(fields), [fields]);
  const presetTiles = useMemo(
    () =>
      Object.fromEntries(fields.map((f) => [f.id, f.tiles])) as Record<
        FieldId,
        Tile[]
      >,
    [fields],
  );

  const [texts, setTexts] = useState(presetTexts);
  const [codec, setCodec] = useState<EncodeDecode | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void import("gpt-tokenizer/encoding/o200k_base").then((mod) => {
      if (cancelled) return;
      setCodec({ encode: mod.encode, decode: mod.decode });
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const systemTiles = useMemo(
    () => tilesForField("system", texts.system, ready, codec, presetTiles),
    [texts.system, ready, codec, presetTiles],
  );
  const example1Tiles = useMemo(
    () =>
      tilesForField("example1", texts.example1, ready, codec, presetTiles),
    [texts.example1, ready, codec, presetTiles],
  );
  const example2Tiles = useMemo(
    () =>
      tilesForField("example2", texts.example2, ready, codec, presetTiles),
    [texts.example2, ready, codec, presetTiles],
  );
  const userTiles = useMemo(
    () => tilesForField("user", texts.user, ready, codec, presetTiles),
    [texts.user, ready, codec, presetTiles],
  );

  const tiles = useMemo(
    () => ({
      system: systemTiles,
      example1: example1Tiles,
      example2: example2Tiles,
      user: userTiles,
    }),
    [systemTiles, example1Tiles, example2Tiles, userTiles],
  );

  const counts = useMemo(() => {
    const system = sumTiles(systemTiles);
    const examples = sumTiles(example1Tiles) + sumTiles(example2Tiles);
    const user = sumTiles(userTiles);
    return { system, examples, user, input: system + examples + user };
  }, [systemTiles, example1Tiles, example2Tiles, userTiles]);

  const edited = useMemo(
    () => fields.some((f) => texts[f.id] !== f.text),
    [fields, texts],
  );

  const setText = useCallback((id: FieldId, text: string) => {
    setTexts((prev) => ({ ...prev, [id]: text }));
  }, []);

  const reset = useCallback(() => {
    setTexts(presetTexts);
  }, [presetTexts]);

  return { texts, setText, tiles, counts, edited, reset, ready };
}