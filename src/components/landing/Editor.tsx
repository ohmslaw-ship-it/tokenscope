"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { MOTION_EASE } from "@/lib/motionEase";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { getModelById } from "@/data/models";
import {
  formatTokenCost,
  tokenCostInr,
  type BillResult,
} from "@/lib/heroBill";
import type { HeroField } from "@/lib/heroPreset";
import { splitTurn, stripRolePrefix } from "@/lib/heroTurns";
import { formatTokenTooltipText } from "@/lib/tokens";
import type { Tile } from "@/lib/tokenTiles";

import type { useLiveTiles } from "@/components/landing/useLiveTiles";

const INR_FORMAT = {
  style: "currency" as const,
  currency: "INR",
  maximumFractionDigits: 0,
};

type LiveTiles = ReturnType<typeof useLiveTiles>;

type OpenState = { system: boolean; examples: boolean };

type EditorProps = {
  fields: HeroField[];
  live: LiveTiles;
  open: OpenState;
  onToggle: (key: "system" | "examples") => void;
  editing: boolean;
  setEditing: (v: boolean) => void;
  bill: BillResult;
  modelId: string;
  replyTokens: number;
  requestsPerDay: number;
  animated: boolean;
  replyHighlight?: boolean;
};

type TipState =
  | {
      kind: "tile";
      x: number;
      y: number;
      below: boolean;
      text: string;
    }
  | {
      kind: "slab";
      x: number;
      y: number;
      text: string;
    }
  | null;

function tileDisplay(t: string): string {
  if (t === "\n") return "↵";
  if (/^\s+$/.test(t)) return "␣";
  return t.trimStart();
}

function tooltipTokenText(t: string): string {
  const withNewlines = t.replace(/\n/g, "↵");
  let formatted = formatTokenTooltipText(withNewlines);
  if (formatted.length > 24) {
    formatted = `${formatted.slice(0, 24)}…`;
  }
  return formatted;
}

function TileList({
  tiles,
  segClass,
  sizeClass,
}: {
  tiles: Tile[];
  segClass: string;
  sizeClass: string;
}) {
  return (
    <span className={sizeClass}>
      {tiles.map((tile, i) => (
        <span
          key={i}
          className={`hx-tile ${segClass}`}
          data-tile=""
          data-text={tooltipTokenText(tile.t)}
          data-n={tile.n}
        >
          {tileDisplay(tile.t)}
        </span>
      ))}
    </span>
  );
}

export function Editor({
  fields,
  live,
  open,
  onToggle,
  editing,
  setEditing,
  bill,
  modelId,
  replyTokens,
  requestsPerDay,
  animated,
  replyHighlight = true,
}: EditorProps) {
  const model = getModelById(modelId);
  const reducedMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [tip, setTip] = useState<TipState>(null);

  const systemText = fields.find((f) => f.id === "system")?.text ?? "";
  const example1Text = live.texts.example1;
  const systemPreview = `${systemText.slice(0, 70)}…`;
  const examplesPreview = `${example1Text.slice(10, 80)}…`;

  const userTiles = stripRolePrefix(live.tiles.user, "Customer");

  const formatTileTip = useCallback(
    (n: number) =>
      formatTokenCost(
        tokenCostInr(
          model,
          "input",
          n,
          live.counts.input,
          requestsPerDay,
        ),
        n,
      ),
    [model, live.counts.input, requestsPerDay],
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent) => {
      if (editing) return;
      if (window.matchMedia("(hover: none)").matches) return;
      const target = (e.target as HTMLElement).closest(
        "[data-tile], [data-reply-row]",
      );
      if (!target) {
        setTip(null);
        return;
      }
      if (target.hasAttribute("data-reply-row")) {
        const slabTip = formatTokenCost(
          tokenCostInr(
            model,
            "output",
            1,
            live.counts.input,
            requestsPerDay,
          ),
          1,
        );
        setTip({
          kind: "slab",
          x: e.clientX,
          y: e.clientY - 12,
          text: `reply token · ${slabTip}`,
        });
        return;
      }
      const tile = target as HTMLElement;
      const text = tile.getAttribute("data-text") ?? "";
      const n = Number(tile.getAttribute("data-n") ?? "1");
      const rect = tile.getBoundingClientRect();
      const gap = 8;
      const above = rect.top - gap;
      const below = above < gap;
      const y = below ? rect.bottom + gap : rect.top - gap;
      let x = rect.left + rect.width / 2;
      const pad = 8;
      x = Math.min(Math.max(x, pad), window.innerWidth - pad);
      setTip({
        kind: "tile",
        x,
        y,
        below,
        text: `'${text}' · ${formatTileTip(n)}`,
      });
    },
    [editing, formatTileTip, model, live.counts.input, requestsPerDay],
  );

  const clearTip = useCallback(() => setTip(null), []);

  useEffect(() => {
    if (!editing) return;
    const el = textareaRef.current;
    if (!el) return;
    el.focus();
    const len = el.value.length;
    el.setSelectionRange(len, len);
  }, [editing]);

  const startEditing = useCallback(() => {
    setEditing(true);
    setTip(null);
  }, [setEditing]);

  const stopEditing = useCallback(() => {
    setEditing(false);
  }, [setEditing]);

  const replyPct = (bill.replyShare * 100).toFixed(1);

  const exampleFields = [
    { id: "example1" as const, tiles: live.tiles.example1 },
    { id: "example2" as const, tiles: live.tiles.example2 },
  ];

  return (
    <div
      ref={cardRef}
      className="hx-editor group"
      onPointerMove={onPointerMove}
      onPointerLeave={clearTip}
      onScroll={clearTip}
    >
      <div className="hx-editor-bar">
        <div className="hx-editor-dots" aria-hidden>
          <span className="hx-editor-dot" />
          <span className="hx-editor-dot" />
          <span className="hx-editor-dot" />
        </div>
        <div className="hx-editor-tab text-fg">support-bot.prompt</div>
      </div>

      <NumberFlowGroup>
      <div className="hx-row">
        <div className="hx-gutter">1</div>
        <div className="hx-row-body">
          <button
            type="button"
            className="hx-fold hx-fold--wrap"
            aria-expanded={open.system}
            onClick={() => onToggle("system")}
          >
            <span
              className={`hx-fold-caret ${open.system ? "hx-fold-caret--open" : ""}`}
            >
              ▶
            </span>
            <span className="font-semibold text-sys">system</span>
            <span className="text-muted hx-meta-nowrap">
              {" "}
              ·{" "}
              <NumberFlow
                value={live.counts.system}
                animated={animated}
                className="inline"
              />{" "}
              tokens
            </span>
            <span className="hx-fold-preview">{systemPreview}</span>
            <span className="hx-fold-cost">
              <NumberFlow
                value={bill.parts.system.inr}
                locales="en-IN"
                format={INR_FORMAT}
                animated={animated}
              />
            </span>
          </button>
          <AnimatePresence initial={false}>
            {open.system ? (
              <motion.div
                className="hx-expand"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <div className="hx-tiles hx-tiles-sm">
                  <TileList
                    tiles={live.tiles.system}
                    segClass="hx-sys"
                    sizeClass="hx-tiles-sm"
                  />
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      <div className="hx-row">
        <div className="hx-gutter">2</div>
        <div className="hx-row-body">
          <button
            type="button"
            className="hx-fold hx-fold--wrap"
            aria-expanded={open.examples}
            onClick={() => onToggle("examples")}
          >
            <span
              className={`hx-fold-caret ${open.examples ? "hx-fold-caret--open" : ""}`}
            >
              ▶
            </span>
            <span className="font-semibold text-ex">examples</span>
            <span className="text-muted hx-meta-nowrap">
              {" "}
              · 2 turns ·{" "}
              <NumberFlow
                value={live.counts.examples}
                animated={animated}
                className="inline"
              />{" "}
              tokens
            </span>
            <span className="hx-fold-preview">{examplesPreview}</span>
            <span className="hx-fold-cost">
              <NumberFlow
                value={bill.parts.examples.inr}
                locales="en-IN"
                format={INR_FORMAT}
                animated={animated}
              />
            </span>
          </button>
          <AnimatePresence initial={false}>
            {open.examples ? (
              <motion.div
                className="hx-expand"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <div className="hx-ex-scroll">
                  {exampleFields.map(({ id, tiles }) => {
                    const { customer, assistant } = splitTurn(tiles);
                    const customerTiles = stripRolePrefix(customer, "Customer");
                    const assistantTiles = stripRolePrefix(
                      assistant,
                      "Assistant",
                    );
                    return (
                      <div key={id}>
                        <div className="hx-turn">
                          <div className="hx-turn-role">customer</div>
                          <div className="hx-turn-tiles">
                            <TileList
                              tiles={customerTiles}
                              segClass="hx-ex"
                              sizeClass="hx-tiles-sm"
                            />
                          </div>
                        </div>
                        {assistantTiles.length > 0 ? (
                          <div className="hx-turn">
                            <div className="hx-turn-role">assistant</div>
                            <div className="hx-turn-tiles">
                              <TileList
                                tiles={assistantTiles}
                                segClass="hx-ex"
                                sizeClass="hx-tiles-sm"
                              />
                            </div>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      <div className="hx-row">
        <div className="hx-gutter">3</div>
        <div className="hx-row-body">
          <div className="hx-fold hx-fold--wrap">
            <span className="hx-fold-caret hx-fold-caret--open">▶</span>
            <span className="font-semibold text-usr">user</span>
            <span className="text-muted hx-meta-nowrap">
              {" "}
              · customer ·{" "}
              <NumberFlow
                value={live.counts.user}
                animated={animated}
                className="inline"
              />{" "}
              tokens
            </span>
            {!live.edited ? (
              <span className="hx-fold-hint hx-edit-hint hidden text-[13px] text-muted group-hover:inline">
                click to edit
              </span>
            ) : null}
            {live.edited ? (
              <button
                type="button"
                className="hx-done ml-auto text-[14px] text-muted underline"
                onClick={() => live.reset()}
              >
                Reset
              </button>
            ) : null}
            <span className="hx-fold-cost">
              <NumberFlow
                value={bill.parts.user.inr}
                locales="en-IN"
                format={INR_FORMAT}
                animated={animated}
              />
            </span>
          </div>
          {editing ? (
            <textarea
              ref={textareaRef}
              className="hx-edit"
              value={live.texts.user}
              onChange={(e) => live.setText("user", e.target.value)}
              readOnly={!live.ready}
              maxLength={4000}
              onBlur={stopEditing}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  stopEditing();
                }
              }}
            />
          ) : (
            <div
              role="button"
              tabIndex={0}
              className="hx-tiles hx-tiles-lg cursor-text"
              onClick={startEditing}
              onKeyDown={(e) => {
                if (e.key === "Enter") startEditing();
              }}
            >
              <TileList
                tiles={userTiles}
                segClass="hx-usr"
                sizeClass="hx-tiles-lg"
              />
              <span className="hx-caret" aria-hidden />
            </div>
          )}
        </div>
      </div>

      <div className="hx-row hx-row--reply">
        <div className="hx-gutter">4</div>
        <div className="hx-row-body">
          <motion.div
            className="hx-reply-row"
            data-reply-row=""
            initial={false}
            animate={{
              backgroundColor:
                replyHighlight || reducedMotion
                  ? "rgba(200, 245, 96, 0.06)"
                  : "rgba(200, 245, 96, 0)",
            }}
            transition={{ duration: 0.5, ease: MOTION_EASE }}
          >
            <span className="hx-reply-left">
              <span className="font-semibold text-rep">reply</span>
              <span className="text-muted hx-meta-nowrap">
                {" "}
                · {replyTokens} tokens
              </span>
            </span>
            <span className="hx-reply-end hx-meta-nowrap">
              <NumberFlow
                value={bill.parts.reply.inr}
                locales="en-IN"
                format={INR_FORMAT}
                animated={animated}
                className="text-rep"
              />
              <span className="text-muted">
                {" "}
                · {replyPct}%
                <span className="hx-reply-pct-long"> of the bill</span>
              </span>
            </span>
          </motion.div>
        </div>
      </div>

      </NumberFlowGroup>

      <AnimatePresence>
        {tip ? (
          <motion.div
            className="hx-tip"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.08 }}
            style={{
              left: tip.x,
              top: tip.y,
              transform:
                tip.kind === "tile"
                  ? `translate(-50%, ${tip.below ? "0" : "-100%"})`
                  : "translate(-50%, -100%)",
            }}
          >
            {tip.text}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}