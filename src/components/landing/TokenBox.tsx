"use client";

import NumberFlow from "@number-flow/react";
import { memo, useId } from "react";

import type { HeroField } from "@/lib/heroPreset";
import type { Tile } from "@/lib/tokenTiles";

import styles from "./TokenBox.module.css";

type TokenBoxProps = {
  fields: HeroField[];
  texts: Record<HeroField["id"], string>;
  tiles: Record<HeroField["id"], Tile[]>;
  counts: {
    system: number;
    examples: number;
    user: number;
    input: number;
  };
  ready: boolean;
  setText: (id: HeroField["id"], text: string) => void;
  edited: boolean;
  reset: () => void;
  replyTokens: number;
  requestsPerDay: number;
  animated: boolean;
};

const groupClass: Record<HeroField["group"], string> = {
  system: styles.gSystem,
  examples: styles.gExamples,
  user: styles.gUser,
};

const TileLayer = memo(function TileLayer({
  tiles,
  group,
}: {
  tiles: Tile[];
  group: HeroField["group"];
}) {
  const g = groupClass[group];
  return (
    <div className={styles.tileLayer} aria-hidden>
      {tiles.map((tile, i) => (
        <span key={i} className={`${styles.tok} ${g}`} data-i={i}>
          {tile.t}
        </span>
      ))}
      {"\u200B"}
    </div>
  );
});

function PromptField({
  id,
  group,
  label,
  text,
  tiles,
  ready,
  setText,
}: {
  id: HeroField["id"];
  group: HeroField["group"];
  label: string;
  text: string;
  tiles: Tile[];
  ready: boolean;
  setText: (id: HeroField["id"], text: string) => void;
}) {
  return (
    <div className={styles.fieldWrap}>
      <TileLayer tiles={tiles} group={group} />
      <textarea
        className={styles.textarea}
        value={text}
        readOnly={!ready}
        spellCheck={false}
        maxLength={4000}
        aria-label={label}
        onChange={(e) => setText(id, e.target.value)}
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

function ReplyTiles({ count }: { count: number }) {
  return (
    <div
      className="flex flex-wrap gap-x-[3px] gap-y-1"
      aria-hidden
    >
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={styles.replyTile} />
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
}: TokenBoxProps) {
  const liveSummaryId = useId();
  const systemField = fields.find((f) => f.id === "system")!;
  const example1 = fields.find((f) => f.id === "example1")!;
  const example2 = fields.find((f) => f.id === "example2")!;
  const userField = fields.find((f) => f.id === "user")!;

  return (
    <div className="bg-panel rounded-[8px] border border-edge focus-within:border-ink">
      <div
        className={`${styles.panel} overflow-hidden rounded-[8px] focus-within:outline-none`}
      >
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

        <div className={styles.body}>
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
              />
              <PromptField
                id="example2"
                group={example2.group}
                label="Example 2"
                text={texts.example2}
                tiles={tiles.example2}
                ready={ready}
                setText={setText}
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
            />
          </div>

          <div className="grid gap-6 px-5 py-4 max-[700px]:grid-cols-1 max-[700px]:gap-2 md:grid-cols-[152px_1fr]">
            <RowLabel
              name="Reply"
              swatchClass="bg-rep"
              count={replyTokens}
              animated={animated}
            />
            <ReplyTiles count={replyTokens} />
          </div>
        </div>
      </div>

      <p id={liveSummaryId} className="sr-only" aria-live="polite">
        {counts.input} tokens in, {replyTokens} tokens of reply.
      </p>
    </div>
  );
}