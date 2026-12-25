"use client";

import NumberFlow from "@number-flow/react";
import { useEffect, useState } from "react";

import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { FX_INR_PER_USD, getModelById } from "@/data/models";
import { collectVisibleText } from "@/lib/pageTokens";
import {
  shortModelLabel,
  useSelectedModelId,
} from "@/lib/selectedModelStore";

const PRICE_FORMAT = {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
} as const;

const COUNT_FORMAT = {
  useGrouping: true,
  maximumFractionDigits: 0,
} as const;

function priceInr(tokenCount: number, inputPricePerM: number): number {
  return ((tokenCount * inputPricePerM) / 1_000_000) * FX_INR_PER_USD;
}

async function countPageTokens(): Promise<number> {
  const mod = await import("gpt-tokenizer/encoding/o200k_base");
  return mod.encode(collectVisibleText(document.body)).length;
}

export function FooterLiveLine() {
  const selectedId = useSelectedModelId();
  const model = getModelById(selectedId);
  const modelShort = shortModelLabel(selectedId);
  const reduced = usePrefersReducedMotion();

  // Only the token count is stored. The price is derived during render from
  // the count and the selected model's input price, so the name and the
  // price always change in the same render.
  const [tokens, setTokens] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    const run = () => {
      void countPageTokens().then((n) => {
        if (!cancelled) setTokens(n);
      });
    };

    void document.fonts.ready.then(() => {
      if (cancelled) return;
      requestAnimationFrame(() => {
        if (!cancelled) run();
      });
    });

    const lateTimer = setTimeout(() => {
      if (!cancelled) run();
    }, 1500);

    const mq = window.matchMedia("(max-width: 900px)");
    const onMq = () => run();
    mq.addEventListener("change", onMq);

    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(run, 300);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelled = true;
      clearTimeout(resizeTimer);
      clearTimeout(lateTimer);
      mq.removeEventListener("change", onMq);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  // Recount when the selection changes, because model names elsewhere on the
  // page change length. The recount only updates the token count.
  useEffect(() => {
    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      void countPageTokens().then((n) => {
        if (!cancelled) setTokens(n);
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [selectedId]);

  const ready = tokens !== null;
  const n = tokens ?? 0;
  const price = priceInr(n, model.inputPricePerM);

  return (
    <p
      className="ft-recap"
      data-ft-live
      style={ready ? undefined : { visibility: "hidden" }}
    >
      On {modelShort}, this page costs{" "}
      <NumberFlow
        value={price}
        locales="en-IN"
        format={PRICE_FORMAT}
        animated={!reduced}
        className="ft-recap-fig"
      />{" "}
      for{" "}
      <NumberFlow
        value={n}
        locales="en-IN"
        format={COUNT_FORMAT}
        animated={!reduced}
        className="ft-recap-fig"
      />{" "}
      tokens.
    </p>
  );
}
