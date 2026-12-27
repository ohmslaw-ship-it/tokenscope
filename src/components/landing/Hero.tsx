"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { motion, MotionConfig } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { BillBar } from "@/components/landing/BillBar";
import { Container } from "@/components/landing/Container";
import { Editor } from "@/components/landing/Editor";
import { ModelKeys } from "@/components/landing/ModelKeys";
import { useLiveTiles } from "@/components/landing/useLiveTiles";
import { getModelById } from "@/data/models";
import {
  setSelectedModelId,
  useSelectedModelId,
} from "@/lib/selectedModelStore";
import { useIntroReveal } from "@/hooks/useIntroReveal";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { billFor, HERO_MODEL_IDS } from "@/lib/heroBill";
import type { HeroPreset } from "@/lib/heroPreset";
import { MOTION_EASE } from "@/lib/motionEase";
import { flowTimingModel, flowTimingQuick } from "@/lib/numberFlowTiming";

const INR_FORMAT = {
  style: "currency" as const,
  currency: "INR",
  maximumFractionDigits: 0,
};

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return true;
  return el.isContentEditable;
}

export function Hero(props: HeroPreset) {
  const live = useLiveTiles(props.fields);
  const { setText: liveSetText, ...liveRest } = live;
  const reduced = usePrefersReducedMotion();
  const modelId = useSelectedModelId();
  const [open, setOpen] = useState({ system: false, examples: false });
  const [editing, setEditing] = useState(false);
  const [changeKind, setChangeKind] = useState<"model" | "text">("model");

  const [seenModelId, setSeenModelId] = useState(modelId);
  const modelChanged = seenModelId !== modelId;
  if (modelChanged) {
    setSeenModelId(modelId);
    setChangeKind("model");
  }
  const barChangeKind = modelChanged ? "model" : changeKind;
  const heroFlowTiming =
    barChangeKind === "model" ? flowTimingModel : flowTimingQuick;

  const totalRevealed = useIntroReveal(500, !reduced);

  const setText = useCallback(
    (id: Parameters<typeof liveSetText>[0], text: string) => {
      setChangeKind("text");
      liveSetText(id, text);
    },
    [liveSetText],
  );

  const liveWithSetText = useMemo(
    () => ({ ...liveRest, setText }),
    [liveRest, setText],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;
      const digit = e.key;
      if (digit < "1" || digit > "6") return;
      const index = Number(digit) - 1;
      const id = HERO_MODEL_IDS[index];
      if (id) setSelectedModelId(id);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const model = getModelById(modelId);

  const bill = useMemo(
    () =>
      billFor(model, liveRest.counts, props.replyTokens, props.requestsPerDay),
    [model, liveRest.counts, props.replyTokens, props.requestsPerDay],
  );

  const heroTotalValue = totalRevealed ? bill.total : 0;

  const toggleOpen = useCallback((key: "system" | "examples") => {
    setOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const dayLabel = new Intl.NumberFormat("en-IN").format(props.requestsPerDay);

  const introTransition = (delay: number, duration = 0.5) =>
    reduced
      ? { duration: 0 }
      : { duration, ease: MOTION_EASE, delay };

  return (
    <MotionConfig reducedMotion="user">
      <section>
        <Container>
          <div className="hx-hero">
            <div className="hx-hero-left hx-hero-left--mobile max-[900px]:contents">
              <motion.div
                className="max-[900px]:order-1"
                variants={fadeUp}
                initial="hidden"
                animate="show"
                transition={introTransition(0)}
              >
                <h1 className="hx-h1 text-[40px] font-medium leading-[1.03] tracking-[-0.04em] text-balance text-fg min-[901px]:text-[56px]">
                  See what your prompt really costs.
                </h1>
              </motion.div>

              <motion.div
                className="max-[900px]:order-2 max-[900px]:contents"
                variants={fadeUp}
                initial="hidden"
                animate="show"
                transition={introTransition(0.1)}
              >
                <p className="hx-sub mt-4 max-w-[440px] text-base leading-normal text-muted min-[901px]:text-[17px] min-[901px]:leading-[1.5] max-[900px]:order-2">
                  Tokenscope shows what a prompt really costs per month, part by
                  part, across the models you would actually use.
                </p>

                <div className="mt-[26px] min-[901px]:mt-9 max-[900px]:order-3">
                  <NumberFlowGroup>
                    <NumberFlow
                      value={heroTotalValue}
                      locales="en-IN"
                      format={INR_FORMAT}
                      animated={!reduced}
                      className="hx-fig hx-bill text-[54px] font-medium leading-none whitespace-nowrap text-fg min-[901px]:text-[64px]"
                      {...heroFlowTiming}
                    />
                  </NumberFlowGroup>
                  <p className="hx-bill-sub mt-3 text-[15px] text-muted">
                    per month on{" "}
                    <span className="font-medium text-fg">{model.name}</span> ·{" "}
                    {dayLabel} requests a day
                  </p>
                </div>

                <div className="hx-keys-block max-[900px]:order-4 max-[900px]:mt-[26px]">
                  <ModelKeys
                    value={modelId}
                    onChange={setSelectedModelId}
                    ids={HERO_MODEL_IDS}
                  />
                  <p className="hx-fold-hint hx-keys-hint text-[14px] text-muted max-[900px]:hidden [@media(hover:none)]:hidden">
                    press 1–6 to switch
                  </p>
                </div>
              </motion.div>
            </div>

            <motion.div
              className="hx-hero-editor max-[900px]:order-5"
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={introTransition(0.2, 0.55)}
            >
              <Editor
                fields={props.fields}
                live={liveWithSetText}
                open={open}
                onToggle={toggleOpen}
                editing={editing}
                setEditing={setEditing}
                bill={bill}
                modelId={modelId}
                replyTokens={props.replyTokens}
                requestsPerDay={props.requestsPerDay}
                animated={!reduced}
              />
            </motion.div>
          </div>

          <div className="mt-7 pb-12 min-[901px]:mt-10 min-[901px]:pb-[72px]">
            <BillBar
              bill={bill}
              animated={!reduced}
              changeKind={barChangeKind}
              introGrow={!reduced}
            />
          </div>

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
        </Container>
      </section>
    </MotionConfig>
  );
}