import type { Tile } from "@/lib/tokenTiles";

const ASSISTANT_MARKER = " Assistant:";

export function splitTurn(tiles: Tile[]): {
  customer: Tile[];
  assistant: Tile[];
} {
  const text = tiles.map((tile) => tile.t).join("");
  const cut = text.indexOf(ASSISTANT_MARKER);
  if (cut < 0) {
    return { customer: tiles, assistant: [] };
  }

  let offset = 0;
  for (let i = 0; i < tiles.length; i++) {
    if (offset === cut) {
      return { customer: tiles.slice(0, i), assistant: tiles.slice(i) };
    }
    offset += tiles[i].t.length;
  }

  return { customer: tiles, assistant: [] };
}

export function stripRolePrefix(
  tiles: Tile[],
  role: "Customer" | "Assistant",
): Tile[] {
  if (tiles.length >= 2 && tiles[0].t.trim() === role && tiles[1]?.t === ":") {
    return tiles.slice(2);
  }
  return tiles;
}