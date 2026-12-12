"use client";

import { useCallback, useEffect, useRef } from "react";

import { getModelById } from "@/data/models";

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

  const centerSelected = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const selected = container.querySelector<HTMLElement>(
      '[role="radio"][aria-checked="true"]',
    );
    if (!selected) return;
    const containerRect = container.getBoundingClientRect();
    const keyRect = selected.getBoundingClientRect();
    const delta =
      keyRect.left -
      containerRect.left -
      (containerRect.width - keyRect.width) / 2;
    container.scrollTo({
      left: container.scrollLeft + delta,
      behavior: "smooth",
    });
  }, []);

  useEffect(() => {
    centerSelected();
  }, [value, centerSelected]);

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
    <div className="flex min-w-0 items-center gap-3 max-[700px]:block">
      <div
        ref={containerRef}
        role="radiogroup"
        aria-label="Model"
        className="flex min-w-0 flex-1 gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden max-[700px]:snap-x max-[700px]:snap-proximity"
        onKeyDown={onKeyDown}
      >
        {ids.map((id) => {
          const selected = id === value;
          const model = getModelById(id);
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(id)}
              className={`flex h-11 shrink-0 cursor-pointer items-center rounded-[6px] border border-b-[3px] px-[18px] text-[15px] font-medium transition-[background-color,color,border-color] duration-[120ms] active:translate-y-px active:border-b-2 ${
                selected
                  ? "border-ink bg-ink text-canvas active:border-b-2"
                  : "border-[#D3D8E0] bg-panel text-ink hover:border-ink"
              }`}
            >
              {model.name}
            </button>
          );
        })}
      </div>
      <p className="hidden shrink-0 text-[14px] text-muted [@media(min-width:700px)]:block [@media(hover:none)]:hidden">
        Press 1–6
      </p>
    </div>
  );
}