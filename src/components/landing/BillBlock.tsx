"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";

import { ModelKeys } from "@/components/landing/ModelKeys";
import { getModelById } from "@/data/models";
import {
  FX_INR_PER_USD,
  HERO_MODEL_IDS,
  PRICES_AS_OF,
  billFor,
  scaleMaxUsd,
  type BillCounts,
} from "@/lib/heroBill";

const SEGMENT_COLORS = {
  system: "#3B5BFF",
  examples: "#12B5A5",
  user: "#FFC531",
  reply: "#FF3D8B",
} as const;

const WIPE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const MODEL_EASE: [number, number, number, number] = [0.65, 0, 0.35, 1];

const SEGMENT_KEYS = ["system", "examples", "user", "reply"] as const;

const LEGEND_LABELS: Record<(typeof SEGMENT_KEYS)[number], string> = {
  system: "System",
  examples: "Examples",
  user: "User",
  reply: "Reply",
};

type BillBlockProps = {
  modelId: string;
  onModelChange: (id: string) => void;
  counts: BillCounts;
  replyTokens: number;
  requestsPerDay: number;
  animated: boolean;
  changeKind: "model" | "text";
};

function clampPct(n: number): number {
  return Math.min(100, Math.max(0, n));
}

export function BillBlock({
  modelId,
  onModelChange,
  counts,
  replyTokens,
  requestsPerDay,
  animated,
  changeKind,
}: BillBlockProps) {
  const model = getModelById(modelId);
  const bill = useMemo(
    () => billFor(model, counts, replyTokens, requestsPerDay),
    [model, counts, replyTokens, requestsPerDay],
  );
  const maxUsd = useMemo(
    () => scaleMaxUsd(counts, replyTokens, requestsPerDay),
    [counts, replyTokens, requestsPerDay],
  );

  const sumUsd =
    bill.parts.system.usd +
    bill.parts.examples.usd +
    bill.parts.user.usd +
    bill.parts.reply.usd;
  const pct = maxUsd > 0 ? clampPct((sumUsd / maxUsd) * 100) : 0;

  const widthTransition =
    changeKind === "model"
      ? { type: "tween" as const, duration: 0.6, ease: MODEL_EASE }
      : { type: "tween" as const, duration: 0.2, ease: "easeOut" as const };

  const flowTiming =
    changeKind === "model"
      ? {
          transformTiming: {
            duration: 600,
            easing: "cubic-bezier(0.65, 0, 0.35, 1)",
          },
          spinTiming: {
            duration: 600,
            easing: "cubic-bezier(0.65, 0, 0.35, 1)",
          },
        }
      : {
          transformTiming: { duration: 200, easing: "ease-out" },
          spinTiming: { duration: 200, easing: "ease-out" },
        };

  const trackRef = useRef<HTMLDivElement>(null);
  const figureRef = useRef<HTMLDivElement>(null);
  const [figureInside, setFigureInside] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    const figure = figureRef.current;
    if (!track || !figure) return;

    const measure = () => {
      if (window.matchMedia("(max-width: 700px)").matches) return;
      const trackW = track.clientWidth;
      const figureW = figure.offsetWidth;
      const innerW = trackW - 8;
      const barRight = (pct / 100) * innerW + 4;
      const room = trackW - barRight;
      setFigureInside(room < figureW + 40);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    ro.observe(figure);
    return () => ro.disconnect();
  }, [pct, bill.total]);

  const replyPct = (bill.replyShare * 100).toFixed(1);
  const inrFormat = {
    style: "currency" as const,
    currency: "INR",
    maximumFractionDigits: 0,
  };

  return (
    <motion.div
      className="hero-intro mt-10 max-[700px]:mt-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.8 }}
    >
      <ModelKeys
        value={modelId}
        onChange={onModelChange}
        ids={HERO_MODEL_IDS}
      />

      <NumberFlowGroup>
        <motion.div
          className="mt-7 mb-3 font-mono text-[32px] font-medium leading-none tracking-[-0.02em] text-ink min-[701px]:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 1.5 }}
        >
          <NumberFlow
            value={bill.total}
            locales="en-IN"
            format={inrFormat}
            animated={animated}
            {...flowTiming}
          />
        </motion.div>

        <div className="relative mt-0 min-[701px]:mt-7">
          <div
            ref={trackRef}
            className="relative h-[72px] border border-dashed border-[#9AA1AE] max-[700px]:h-11"
          >
            <div className="absolute inset-1">
              <motion.div
                className="flex h-16 min-w-[8px] overflow-hidden max-[700px]:h-9"
                initial={{
                  width: `${pct}%`,
                  clipPath: "inset(0 100% 0 0)",
                }}
                animate={{
                  width: `${pct}%`,
                  clipPath: "inset(0 0% 0 0)",
                }}
                transition={{
                  width: widthTransition,
                  clipPath: {
                    duration: 0.9,
                    ease: WIPE_EASE,
                    delay: 0.9,
                  },
                }}
              >
                {SEGMENT_KEYS.map((key, i) => (
                  <motion.div
                    key={key}
                    className="min-w-0 shrink basis-0"
                    style={{
                      background: SEGMENT_COLORS[key],
                      boxShadow:
                        i > 0 ? "inset 2px 0 0 #F7F8FA" : undefined,
                    }}
                    initial={{ flexGrow: bill.parts[key].usd }}
                    animate={{ flexGrow: bill.parts[key].usd }}
                    transition={widthTransition}
                  />
                ))}
              </motion.div>
            </div>

            <motion.div
              ref={figureRef}
              className="pointer-events-none absolute top-0 bottom-0 hidden items-center font-mono text-[56px] font-medium leading-none tracking-[-0.02em] whitespace-nowrap text-ink min-[701px]:flex"
              initial={{ opacity: 0 }}
              animate={{
                opacity: 1,
                left: figureInside
                  ? `calc(${pct}% - 20px)`
                  : `calc(${pct}% + 4px + 20px)`,
                x: figureInside ? "-100%" : 0,
              }}
              transition={{
                left: widthTransition,
                x: widthTransition,
                opacity: { duration: 0.4, delay: 1.5 },
              }}
            >
              <NumberFlow
                value={bill.total}
                locales="en-IN"
                format={inrFormat}
                animated={animated}
                {...flowTiming}
              />
            </motion.div>
          </div>
        </div>

        <ul className="mt-5 flex flex-wrap gap-x-7 gap-y-2 text-[15px]">
          {SEGMENT_KEYS.map((key) => (
            <li key={key} className="flex items-center gap-2">
              <span
                className="size-2.5 shrink-0"
                style={{ background: SEGMENT_COLORS[key] }}
                aria-hidden
              />
              <span className="font-medium text-ink">{LEGEND_LABELS[key]}</span>
              <NumberFlow
                value={bill.parts[key].inr}
                locales="en-IN"
                format={inrFormat}
                animated={animated}
                className="text-muted"
                {...flowTiming}
              />
              {key === "reply" ? (
                <span className="font-medium text-ink"> · {replyPct}%</span>
              ) : null}
            </li>
          ))}
        </ul>
      </NumberFlowGroup>

      <p className="mt-4 max-w-[640px] text-[14px] leading-snug text-muted">
        Full width is GPT-6.3 Astra, the priciest model. Monthly at{" "}
        {new Intl.NumberFormat("en-IN").format(requestsPerDay)} requests a day;
        prices as of {PRICES_AS_OF}, ₹{FX_INR_PER_USD.toFixed(2)} to the
        dollar.
      </p>

      <p className="sr-only" aria-live="polite">
        {model.name}: ₹
        {new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(
          bill.total,
        )}{" "}
        a month, ₹
        {new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(
          bill.parts.reply.inr,
        )}{" "}
        of it the reply.
      </p>
    </motion.div>
  );
}