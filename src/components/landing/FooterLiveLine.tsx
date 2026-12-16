"use client";

import { useEffect, useRef, useState } from "react";

import { FX_INR_PER_USD, getModelById } from "@/data/models";
import { collectVisibleText } from "@/lib/pageTokens";
import {
  shortModelLabel,
  useSelectedModelId,
} from "@/lib/selectedModelStore";

const INR_PRICE = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

type Result = { n: number; inr: number };

function priceInr(tokenCount: number, inputPricePerM: number): number {
  return (tokenCount * inputPricePerM) / 1_000_000 * FX_INR_PER_USD;
}

function formatRupeeParts(inr: number): { symbol: string; rest: string } {
  const formatted = INR_PRICE.format(inr);
  if (formatted.startsWith("₹")) {
    return { symbol: "₹", rest: formatted.slice(1).trimStart() };
  }
  return { symbol: "", rest: formatted };
}

async function measure(inputPricePerM: number): Promise<Result | null> {
  const mod = await import("gpt-tokenizer/encoding/o200k_base");
  const text = collectVisibleText(document.body);
  const n = mod.encode(text).length;
  return { n, inr: priceInr(n, inputPricePerM) };
}

export function FooterLiveLine() {
  const selectedId = useSelectedModelId();
  const model = getModelById(selectedId);
  const modelShort = shortModelLabel(selectedId);
  const inputPricePerMRef = useRef(model.inputPricePerM);

  const [result, setResult] = useState<Result | null>(null);
  const skipSelectionRemeasureRef = useRef(true);

  useEffect(() => {
    inputPricePerMRef.current = model.inputPricePerM;
  }, [model.inputPricePerM]);

  useEffect(() => {
    let cancelled = false;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    const run = () => {
      void measure(inputPricePerMRef.current).then((r) => {
        if (!cancelled && r) setResult(r);
      });
    };

    const scheduleAfterLayout = () => {
      void document.fonts.ready.then(() => {
        if (cancelled) return;
        requestAnimationFrame(() => {
          if (!cancelled) run();
        });
      });
    };

    scheduleAfterLayout();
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

  useEffect(() => {
    if (skipSelectionRemeasureRef.current) {
      skipSelectionRemeasureRef.current = false;
      return;
    }
    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      void measure(inputPricePerMRef.current).then((r) => {
        if (!cancelled && r) setResult(r);
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [selectedId]);

  const hidden = result ? undefined : { visibility: "hidden" as const };
  const nDisplay = result ? result.n.toLocaleString("en-IN") : "000";
  const priceParts = result ? formatRupeeParts(result.inr) : null;

  return (
    <p className="ft-live" data-ft-live>
      This page is{" "}
      <span className="ft-live-n" style={hidden}>
        {nDisplay}
      </span>{" "}
      tokens. Reading it costs{" "}
      <span className="ft-live-keep">
        {modelShort}{" "}
        {priceParts ? (
          <>
            <span className="ft-rs">{priceParts.symbol}</span>
            <span className="ft-live-p">{priceParts.rest}</span>
          </>
        ) : (
          <span className="ft-live-p" style={hidden}>
            ₹0.000
          </span>
        )}
        .
      </span>
    </p>
  );
}