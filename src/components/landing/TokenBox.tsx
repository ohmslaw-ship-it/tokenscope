"use client";

import NumberFlow from "@number-flow/react";
import { motion } from "motion/react";
import { memo, useCallback, useEffect, useId, useRef, useState } from "react";

import type { HeroField } from "@/lib/heroPreset";
import { formatTokenTooltipText } from "@/lib/tokens";
import type { Tile } from "@/lib/tokenTiles";

type FieldId = HeroField["id"];

type ActiveTile =
  | { kind: "prompt"; fieldId: FieldId; tileIndex: number; el: HTMLElement }
  | { kind: "reply"; tileIndex: number; el: HTMLElement }
  | null;

type TokenBoxProps = {
  fields: HeroField[];
  texts: Record<FieldId, string>;
  tiles: Record<FieldId, Tile[]>;
  counts: {
    system: number;
    examples: number;
    user: number;
    input: number;
  };
  ready: boolean;
  setText: (id: FieldId, text: string) => void;
  edited: boolean;
  reset: () => void;
  replyTokens: number;
  requestsPerDay: number;
  animated: boolean;
  formatTip: (info: { kind: "input" | "output"; n: number }) => string;
  modelKey: string;
};

const groupClass: Record<HeroField["group"], string> = {
  system: "tb-sys",
  examples: "tb-ex",
  user: "tb-usr",
};

function tooltipQuote(text: string): string {
  const withNewlines = text.replace(/\n/g, "↵");
  const formatted = formatTokenTooltipText(withNewlines);
  if (formatted.length > 24) {
    return `'${formatted.slice(0, 24)}…'`;
  }
  return `'${formatted}'`;
}

const TileLayer = memo(function TileLayer({
  tiles,
  group,
  fieldId,
  activeIndex,
}: {
  tiles: Tile[];
  group: HeroField["group"];
  fieldId: FieldId;
  activeIndex: number | null;
}) {
  const g = groupClass[group];
  return (
    <div className="tb-layer" aria-hidden>
      {tiles.map((tile, i) => (
        <span
          key={i}
          data-tok
          data-i={i}
          data-field={fieldId}
          className={`tb-tok ${g} ${activeIndex === i ? "tb-tok-active" : ""}`}
        >
          {tile.t}
        </span>
      ))}
      {"\u200B"}
    </div>
  );
});

function findTileIndexAtCaret(tiles: Tile[], caret: number): number {
  if (tiles.length === 0) return 0;
  const pos = Math.max(0, caret - 1);
  let cursor = 0;
  for (let i = 0; i < tiles.length; i++) {
    const end = cursor + tiles[i].t.length;
    if (pos >= cursor && pos < end) return i;
    cursor = end;
  }
  return tiles.length - 1;
}

function PromptField({
  id,
  group,
  label,
  text,
  tiles,
  ready,
  setText,
  activeIndex,
  onPointerOverTiles,
  onCaretTile,
  onPointerLeaveField,
  onBlurClear,
}: {
  id: FieldId;
  group: HeroField["group"];
  label: string;
  text: string;
  tiles: Tile[];
  ready: boolean;
  setText: (id: FieldId, text: string) => void;
  activeIndex: number | null;
  onPointerOverTiles: (
    id: FieldId,
    tileIndex: number,
    el: HTMLElement,
  ) => void;
  onCaretTile: (id: FieldId, tileIndex: number, el: HTMLElement) => void;
  onPointerLeaveField: () => void;
  onBlurClear: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  const syncCaretTile = useCallback(
    (ta: HTMLTextAreaElement) => {
      if (ta.selectionStart !== ta.selectionEnd) return;
      const idx = findTileIndexAtCaret(tiles, ta.selectionStart);
      const el = wrapRef.current?.querySelector<HTMLElement>(
        `[data-tok][data-i="${idx}"]`,
      );
      if (el) onCaretTile(id, idx, el);
    },
    [tiles, id, onCaretTile],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLTextAreaElement>) => {
      if (window.matchMedia("(hover: none)").matches) return;
      const ta = e.currentTarget;
      if (rafRef.current !== null) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        ta.style.pointerEvents = "none";
        const under = document.elementFromPoint(e.clientX, e.clientY);
        ta.style.pointerEvents = "";
        if (!under || !wrapRef.current?.contains(under)) return;
        const tok = under.closest<HTMLElement>("[data-tok]");
        if (tok && wrapRef.current.contains(tok)) {
          const tileIndex = Number(tok.dataset.i);
          onPointerOverTiles(id, tileIndex, tok);
        }
      });
    },
    [id, onPointerOverTiles],
  );

  return (
    <div className="tb-field" ref={wrapRef}>
      <TileLayer
        tiles={tiles}
        group={group}
        fieldId={id}
        activeIndex={activeIndex}
      />
      <textarea
        className="tb-input"
        value={text}
        readOnly={!ready}
        spellCheck={false}
        maxLength={4000}
        aria-label={label}
        onChange={(e) => setText(id, e.target.value)}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeaveField}
        onSelect={(e) => syncCaretTile(e.currentTarget)}
        onKeyUp={(e) => syncCaretTile(e.currentTarget)}
        onClick={(e) => syncCaretTile(e.currentTarget)}
        onFocus={(e) => syncCaretTile(e.currentTarget)}
        onBlur={onBlurClear}
      />
    </div>
  );
}

function RowLabel({
  name,
  swatchClass,
  count,
  animated,
}: {
  name: string;
  swatchClass: string;
  count: number;
  animated: boolean;
}) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <span className={`size-2.5 shrink-0 ${swatchClass}`} aria-hidden />
        <span className="text-[15px] font-medium text-ink">{name}</span>
      </div>
      <p className="mt-1 pl-[18px] text-[15px]">
        <NumberFlow
          value={count}
          locales="en-IN"
          suffix=" tokens"
          animated={animated}
          className="hero-figure text-ink"
          style={{ fontVariantNumeric: "tabular-nums" }}
        />
      </p>
    </div>
  );
}

function ReplyTiles({
  count,
  activeIndex,
}: {
  count: number;
  activeIndex: number | null;
}) {
  return (
    <div className="flex flex-wrap gap-x-[3px] gap-y-1" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          data-tok
          data-i={i}
          className={`tb-reply ${activeIndex === i ? "tb-reply-active" : ""}`}
        />
      ))}
    </div>
  );
}

export function TokenBox({
  fields,
  texts,
  tiles,
  counts,
  ready,
  setText,
  edited,
  reset,
  replyTokens,
  animated,
  formatTip,
  modelKey,
}: TokenBoxProps) {
  const liveSummaryId = useId();
  const panelWrapRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const [pointerTile, setPointerTile] = useState<ActiveTile>(null);
  const [caretTile, setCaretTile] = useState<ActiveTile>(null);
  const [tooltipPos, setTooltipPos] = useState<{
    left: number;
    top: number;
    below: boolean;
  } | null>(null);
  const [tooltipVisible, setTooltipVisible] = useState(false);

  const activeTile = pointerTile ?? caretTile;

  const systemField = fields.find((f) => f.id === "system")!;
  const example1 = fields.find((f) => f.id === "example1")!;
  const example2 = fields.find((f) => f.id === "example2")!;
  const userField = fields.find((f) => f.id === "user")!;

  const clearPointer = useCallback(() => setPointerTile(null), []);
  const clearCaret = useCallback(() => setCaretTile(null), []);

  const onPointerOverTiles = useCallback(
    (fieldId: FieldId, tileIndex: number, el: HTMLElement) => {
      setPointerTile({ kind: "prompt", fieldId, tileIndex, el });
    },
    [],
  );

  const onCaretTile = useCallback(
    (fieldId: FieldId, tileIndex: number, el: HTMLElement) => {
      if (window.matchMedia("(hover: none)").matches) {
        setCaretTile({ kind: "prompt", fieldId, tileIndex, el });
      } else if (!pointerTile) {
        setCaretTile({ kind: "prompt", fieldId, tileIndex, el });
      }
    },
    [pointerTile],
  );

  const promptActiveFor = (id: FieldId): number | null => {
    if (activeTile?.kind === "prompt" && activeTile.fieldId === id) {
      return activeTile.tileIndex;
    }
    return null;
  };

  const replyActiveIndex =
    activeTile?.kind === "reply" ? activeTile.tileIndex : null;

  useEffect(() => {
    const wrap = panelWrapRef.current;
    const body = bodyRef.current;
    if (!wrap || !body || !activeTile) {
      setTooltipVisible(false);
      return;
    }

    const { el } = activeTile;
    const wrapRect = wrap.getBoundingClientRect();
    const tileRect = el.getBoundingClientRect();
    const bodyRect = body.getBoundingClientRect();

    const visible =
      tileRect.bottom > bodyRect.top && tileRect.top < bodyRect.bottom;
    if (!visible) {
      setTooltipVisible(false);
      return;
    }

    const tooltipW = 280;
    const centerX =
      tileRect.left + tileRect.width / 2 - wrapRect.left;
    const clampedX = Math.min(
      Math.max(centerX, 8 + tooltipW / 2),
      wrapRect.width - 8 - tooltipW / 2,
    );
    const aboveGap = tileRect.top - bodyRect.top;
    const below = aboveGap < 40;
    const top = below
      ? tileRect.bottom - wrapRect.top + 8
      : tileRect.top - wrapRect.top - 8;

    setTooltipPos({ left: clampedX, top, below });
    setTooltipVisible(true);
  }, [activeTile, tiles, texts, modelKey]);

  let tooltipContent: string | null = null;
  if (activeTile?.kind === "prompt") {
    const tile = tiles[activeTile.fieldId][activeTile.tileIndex];
    if (tile) {
      tooltipContent = `${tooltipQuote(tile.t)} · ${formatTip({ kind: "input", n: tile.n })}`;
    }
  } else if (activeTile?.kind === "reply") {
    tooltipContent = `reply token · ${formatTip({ kind: "output", n: 1 })}`;
  }

  const onReplyPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (window.matchMedia("(hover: none)").matches) return;
      const target = e.target as HTMLElement;
      const tile = target.closest<HTMLElement>("[data-tok]");
      if (!tile) {
        clearPointer();
        return;
      }
      const tileIndex = Number(tile.dataset.i);
      setPointerTile({ kind: "reply", tileIndex, el: tile });
    },
    [clearPointer],
  );

  return (
    <div className="rounded-[8px] border border-edge bg-panel focus-within:border-ink">
      <div className="tb-box overflow-hidden rounded-[8px] focus-within:outline-none">
        <header className="flex h-[52px] shrink-0 items-center justify-between border-b border-edge px-5 text-[15px]">
          <p className="min-w-0 truncate">
            <span className="font-medium text-ink">Support bot prompt</span>
            <span className="text-muted max-[700px]:hidden">
              {" "}
              · edit anything
            </span>
          </p>
          <div className="flex shrink-0 items-center gap-5">
            <NumberFlow
              value={counts.input}
              locales="en-IN"
              suffix=" tokens in"
              animated={animated}
              className="hero-figure text-ink"
              style={{ fontVariantNumeric: "tabular-nums" }}
            />
            <button
              type="button"
              onClick={reset}
              className={`text-muted underline decoration-muted underline-offset-[3px] hover:text-ink hover:decoration-ink ${
                edited ? "" : "invisible"
              }`}
            >
              Reset
            </button>
          </div>
        </header>

        <div ref={panelWrapRef} className="relative min-h-0 flex-1">
          <div
            ref={bodyRef}
            className="tb-body"
            onPointerLeave={clearPointer}
          >
            <div className="grid gap-6 border-b border-line px-5 py-4 max-[700px]:grid-cols-1 max-[700px]:gap-2 md:grid-cols-[152px_1fr]">
              <RowLabel
                name="System"
                swatchClass="bg-sys"
                count={counts.system}
                animated={animated}
              />
              <PromptField
                id="system"
                group={systemField.group}
                label={systemField.label}
                text={texts.system}
                tiles={tiles.system}
                ready={ready}
                setText={setText}
                activeIndex={promptActiveFor("system")}
                onPointerOverTiles={onPointerOverTiles}
                onCaretTile={onCaretTile}
                onPointerLeaveField={clearPointer}
                onBlurClear={clearCaret}
              />
            </div>

            <div className="grid gap-6 border-b border-line px-5 py-4 max-[700px]:grid-cols-1 max-[700px]:gap-2 md:grid-cols-[152px_1fr]">
              <RowLabel
                name="Examples"
                swatchClass="bg-ex"
                count={counts.examples}
                animated={animated}
              />
              <div className="flex flex-col gap-3.5">
                <PromptField
                  id="example1"
                  group={example1.group}
                  label="Example 1"
                  text={texts.example1}
                  tiles={tiles.example1}
                  ready={ready}
                  setText={setText}
                  activeIndex={promptActiveFor("example1")}
                  onPointerOverTiles={onPointerOverTiles}
                  onCaretTile={onCaretTile}
                  onPointerLeaveField={clearPointer}
                  onBlurClear={clearCaret}
                />
                <PromptField
                  id="example2"
                  group={example2.group}
                  label="Example 2"
                  text={texts.example2}
                  tiles={tiles.example2}
                  ready={ready}
                  setText={setText}
                  activeIndex={promptActiveFor("example2")}
                  onPointerOverTiles={onPointerOverTiles}
                  onCaretTile={onCaretTile}
                  onPointerLeaveField={clearPointer}
                  onBlurClear={clearCaret}
                />
              </div>
            </div>

            <div className="grid gap-6 border-b border-line px-5 py-4 max-[700px]:grid-cols-1 max-[700px]:gap-2 md:grid-cols-[152px_1fr]">
              <RowLabel
                name="User"
                swatchClass="bg-usr"
                count={counts.user}
                animated={animated}
              />
              <PromptField
                id="user"
                group={userField.group}
                label={userField.label}
                text={texts.user}
                tiles={tiles.user}
                ready={ready}
                setText={setText}
                activeIndex={promptActiveFor("user")}
                onPointerOverTiles={onPointerOverTiles}
                onCaretTile={onCaretTile}
                onPointerLeaveField={clearPointer}
                onBlurClear={clearCaret}
              />
            </div>

            <div
              className="grid gap-6 px-5 py-4 max-[700px]:grid-cols-1 max-[700px]:gap-2 md:grid-cols-[152px_1fr]"
              onPointerMove={onReplyPointerMove}
            >
              <RowLabel
                name="Reply"
                swatchClass="bg-rep"
                count={replyTokens}
                animated={animated}
              />
              <ReplyTiles count={replyTokens} activeIndex={replyActiveIndex} />
            </div>
          </div>

          {tooltipVisible && tooltipContent && tooltipPos ? (
            <motion.div
              className="pointer-events-none absolute z-10 max-w-none -translate-x-1/2 rounded-[3px] bg-ink px-2.5 py-1.5 font-mono text-[13px] whitespace-nowrap text-canvas"
              style={{
                left: tooltipPos.left,
                top: tooltipPos.top,
                transform: tooltipPos.below
                  ? "translate(-50%, 0)"
                  : "translate(-50%, -100%)",
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.08 }}
            >
              {tooltipContent}
            </motion.div>
          ) : null}
        </div>
      </div>

      <p id={liveSummaryId} className="sr-only" aria-live="polite">
        {counts.input} tokens in, {replyTokens} tokens of reply.
      </p>
    </div>
  );
}