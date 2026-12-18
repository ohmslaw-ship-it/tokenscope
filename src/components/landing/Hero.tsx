"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { motion, MotionConfig } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { BillBar } from "@/components/landing/BillBar";
import { Container } from "@/components/landing/Container";
import { Editor } from "@/components/landing/Editor";
import { ModelKeys } from "@/components/landing/ModelKeys";
import { useLiveTiles } from "@/components/landing/useLiveTiles";
import { defaultModelId, getModelById } from "@/data/models";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { billFor, HERO_MODEL_IDS, scaleMaxUsd } from "@/lib/heroBill";
import type { HeroPreset } from "@/lib/heroPreset";

const INTRO_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const INR_FORMAT = {
  style: "currency" as const,
  currency: "INR",
  maximumFractionDigits: 0,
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
  const [modelId, setModelId] = useState(defaultModelId);
  const [open, setOpen] = useState({ system: false, examples: false });
  const [editing, setEditing] = useState(false);
  const [changeKind, setChangeKind] = useState<"model" | "text">("model");

  const setModelIdWithKind = useCallback((id: string) => {
    setChangeKind("model");
    setModelId(id);
  }, []);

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
      if (id) setModelIdWithKind(id);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setModelIdWithKind]);

  const model = getModelById(modelId);

  const bill = useMemo(
    () =>
      billFor(model, liveRest.counts, props.replyTokens, props.requestsPerDay),
    [model, liveRest.counts, props.replyTokens, props.requestsPerDay],
  );

  const maxUsd = useMemo(
    () => scaleMaxUsd(liveRest.counts, props.replyTokens, props.requestsPerDay),
    [liveRest.counts, props.replyTokens, props.requestsPerDay],
  );

  const toggleOpen = useCallback((key: "system" | "examples") => {
    setOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const dayLabel = new Intl.NumberFormat("en-IN").format(props.requestsPerDay);

  return (
    <MotionConfig reducedMotion="user">
      <noscript>
        <style>{".hero-intro{opacity:1!important;transform:none!important}"}</style>
      </noscript>
      <section>
        <Container>
          <div className="hx-hero">
            <motion.div
              className="hx-hero-left hx-hero-left--mobile hero-intro max-[900px]:contents"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: INTRO_EASE }}
            >
              <motion.div className="max-[900px]:order-1">
                <h1 className="hx-h1 text-[40px] font-medium leading-[1.03] tracking-[-0.04em] text-balance text-fg min-[901px]:text-[56px]">
                  See what your prompt really costs.
                </h1>
                <p className="hx-sub mt-4 max-w-[440px] text-base leading-normal text-muted min-[901px]:text-[17px] min-[901px]:leading-[1.5]">
                  Tokenscope shows what a prompt really costs per month, part by
                  part, across the models you would actually use.
                </p>
              </motion.div>

              <motion.div className="mt-[26px] min-[901px]:mt-9 max-[900px]:order-2">
                <NumberFlowGroup>
                  <NumberFlow
                    value={bill.total}
                    locales="en-IN"
                    format={INR_FORMAT}
                    animated={!reduced}
                    className="hx-fig hx-bill font-mono text-[54px] font-medium leading-none tracking-[-0.06em] whitespace-nowrap text-fg min-[901px]:text-[64px]"
                  />
                </NumberFlowGroup>
                <p className="hx-bill-sub mt-3 text-[15px] text-muted">
                  per month on{" "}
                  <span className="font-medium text-fg">{model.name}</span> ·{" "}
                  {dayLabel} requests a day
                </p>
              </motion.div>

              <motion.div className="mt-[26px] min-[901px]:mt-[26px] max-[900px]:order-3">
                <ModelKeys
                  value={modelId}
                  onChange={setModelIdWithKind}
                  ids={HERO_MODEL_IDS}
                />
                <p className="hx-fold-hint hx-keys-hint mt-1.5 font-mono text-[13px] text-muted opacity-70 max-[900px]:hidden [@media(hover:none)]:hidden">
                  press 1–6 to switch
                </p>
              </motion.div>
            </motion.div>

            <motion.div
              className="hx-hero-editor hero-intro max-[900px]:order-4"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: INTRO_EASE, delay: 0.15 }}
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

          <motion.div
            className="hero-intro mt-7 pb-12 min-[901px]:mt-10 min-[901px]:pb-[72px]"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: INTRO_EASE, delay: 0.3 }}
          >
            <BillBar
              bill={bill}
              maxUsd={maxUsd}
              counts={liveRest.counts}
              replyTokens={props.replyTokens}
              requestsPerDay={props.requestsPerDay}
              animated={!reduced}
              changeKind={changeKind}
            />
          </motion.div>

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