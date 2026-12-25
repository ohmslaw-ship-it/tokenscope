export type Tile = { t: string; n: number };

export function tilesFromText(
  text: string,
  encode: (s: string) => number[],
  decode: (ids: number[]) => string,
): Tile[] {
  if (text === "") {
    return [];
  }

  try {
    const ids = encode(text);
    const tiles: Tile[] = [];
    let pending: number[] = [];

    for (const id of ids) {
      pending.push(id);
      const s = decode(pending);
      if (!s.endsWith("\uFFFD")) {
        tiles.push({ t: s, n: pending.length });
        pending = [];
      }
    }

    if (pending.length > 0) {
      const s = decode(pending);
      tiles.push({ t: s, n: pending.length });
    }

    const joined = tiles.map((tile) => tile.t).join("");
    if (joined !== text) {
      return [{ t: text, n: Math.max(1, Math.ceil(text.length / 4)) }];
    }

    return tiles;
  } catch {
    return [{ t: text, n: Math.max(1, Math.ceil(text.length / 4)) }];
  }
}