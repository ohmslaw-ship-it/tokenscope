"use client";

import { useCallback, useRef } from "react";

import { getModelById } from "@/data/models";

const SHORT_LABELS: Record<string, string> = {
  "gpt-6.3-astra": "Astra",
  "claude-opus-5-5": "Opus 5.5",
  "gpt-6.2-sol": "Sol",
  "grok-4.7": "Grok 4.7",
  "gemini-4-hydrogen": "Hydrogen",
  "gpt-6-luna": "Luna",
};

type ModelKeysProps = {
  value: string;
  onChange: (id: string) => void;
  ids: readonly string[];
};

export function ModelKeys({ value, onChange, ids }: ModelKeysProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const indexOf = useCallback(
    (id: string) => {
      const i = ids.indexOf(id);
      return i >= 0 ? i : 0;
    },
    [ids],
  );

  const focusKey = useCallback(
    (index: number) => {
      const id = ids[index];
      if (id) onChange(id);
    },
    [ids, onChange],
  );

  const onKeyDown = (e: React.KeyboardEvent) => {
    const current = indexOf(value);
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      const next = (current - 1 + ids.length) % ids.length;
      focusKey(next);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = (current + 1) % ids.length;
      focusKey(next);
    }
  };

  return (
    <div
      ref={containerRef}
      role="radiogroup"
      aria-label="Model"
      className="flex flex-none flex-nowrap gap-1.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden max-[900px]:flex-wrap max-[1100px]:flex-nowrap"
      onKeyDown={onKeyDown}
    >
      {ids.map((id) => {
        const selected = id === value;
        const model = getModelById(id);
        const short = SHORT_LABELS[id] ?? model.name;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={model.name}
            title={model.name}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(id)}
            className={`hx-key flex h-10 shrink-0 cursor-pointer items-center rounded-[12px] border px-3 text-sm font-medium transition-[background-color,color,border-color] duration-150 ${
              selected
                ? "border-fg bg-fg text-bg"
                : "border-hair bg-raised text-fg"
            }`}
          >
            {short}
          </button>
        );
      })}
    </div>
  );
}