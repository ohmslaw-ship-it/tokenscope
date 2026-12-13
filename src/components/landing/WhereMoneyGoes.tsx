"use client";

import NumberFlow, { NumberFlowGroup } from "@number-flow/react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useMemo, useState } from "react";

import { Container } from "@/components/landing/Container";
import { ModelKeys } from "@/components/landing/ModelKeys";
import { defaultModelId, getModelById } from "@/data/models";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { billFor, HERO_MODEL_IDS } from "@/lib/heroBill";
import type { HeroField, HeroPreset } from "@/lib/heroPreset";

const STACK_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const MAX_BLOCKS = 24;

const INR_FORMAT = {
  style: "currency" as const,
  currency: "INR",
  maximumFractionDigits: 0,
};

const PCT_FORMAT = {
  style: "percent" as const,
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
};

const PART_KEYS = ["system", "examples", "user", "reply"] as const;
type PartKey = (typeof PART_KEYS)[number];

const PART_LABEL: Record<PartKey, string> = {
  system: "System",
  examples: "Examples",
  user: "User",
  reply: "Reply",
};

const BLOCK_CLASS: Record<PartKey, string> = {
  system: "mg-block--sys",
  examples: "mg-block--ex",
  user: "mg-block--usr",
  reply: "mg-block--rep",
};

function presetCounts(fields: HeroField[]) {
  let system = 0;
  let examples = 0;
  let user = 0;
  for (const field of fields) {
    const n = field.tiles.reduce((sum, tile) => sum + tile.n, 0);
    if (field.group === "system") system += n;
    else if (field.group === "examples") examples += n;
    else if (field.group === "user") user += n;
  }
  const input = system + examples + user;
  return { system, examples, user, input };
}

function blockCount(usd: number, maxUsd: number): number {
  if (maxUsd <= 0) return 1;
  return Math.min(MAX_BLOCKS, Math.max(1, Math.round((usd / maxUsd) * MAX_BLOCKS)));
}

const stackBlockVariants = {
  hidden: {
    opacity: 0,
    scaleY: 0.4,
    transformOrigin: "bottom" as const,
  },
  shown: {
    opacity: 1,
    scaleY: 1,
    transition: { duration: 0.3, ease: STACK_EASE },
  },
};

const stackGridVariants = {
  hidden: {},
  shown: {
    transition: { staggerChildren: 0 },
  },
};

const stackColumnVariants = {
  hidden: {},
  shown: {
    transition: { staggerChildren: 0.025, staggerFrom: "first" as const },
  },
};

type StackColumnProps = {
  part: PartKey;
  count: number;
  reduced: boolean;
  stacksRevealed: boolean;
};

function StackColumn({
  part,
  count,
  reduced,
  stacksRevealed,
}: StackColumnProps) {
  return (
    <motion.div className="mg-col" variants={stackColumnVariants}>
      <AnimatePresence initial={false}>
        {Array.from({ length: count }, (_, i) => (
          <motion.span
            key={`${part}-${i}`}
            className={`mg-block ${BLOCK_CLASS[part]}`}
            variants={stackBlockVariants}
            initial={reduced ? false : stacksRevealed ? false : "hidden"}
            animate={reduced ? undefined : stacksRevealed ? "shown" : undefined}
            exit={{
              opacity: 0,
              scaleY: 0.4,
              transformOrigin: "bottom",
              transition: { duration: 0.2, ease: STACK_EASE },
            }}
          />
        ))}
      </AnimatePresence>
    </motion.div>
  );
}

export function WhereMoneyGoes(props: HeroPreset) {
  const reduced = usePrefersReducedMotion();
  const [modelId, setModelId] = useState(defaultModelId);
  const [stacksInView, setStacksInView] = useState(false);

  const counts = useMemo(() => presetCounts(props.fields), [props.fields]);

  const model = getModelById(modelId);

  const bill = useMemo(
    () =>
      billFor(model, counts, props.replyTokens, props.requestsPerDay),
    [model, counts, props.replyTokens, props.requestsPerDay],
  );

  const maxPartUsd = useMemo(() => {
    const { system, examples, user, reply } = bill.parts;
    return Math.max(system.usd, examples.usd, user.usd, reply.usd);
  }, [bill.parts]);

  const blocksByPart = useMemo(() => {
    const { system, examples, user, reply } = bill.parts;
    return {
      system: blockCount(system.usd, maxPartUsd),
      examples: blockCount(examples.usd, maxPartUsd),
      user: blockCount(user.usd, maxPartUsd),
      reply: blockCount(reply.usd, maxPartUsd),
    };
  }, [bill.parts, maxPartUsd]);

  const tokenCount = (part: PartKey) =>
    part === "reply" ? props.replyTokens : counts[part];

  const dayLabel = new Intl.NumberFormat("en-IN").format(props.requestsPerDay);
  return (
    <MotionConfig reducedMotion="user">
      <noscript>
        <style>{`.mg-block{opacity:1!important;transform:none!important}`}</style>
      </noscript>
      <section id="how" className="mg-section">
        <Container>
          <div className="mg-grid">
            <div className="mg-left">
              <h2 className="mg-h2">Where the money goes</h2>
              <p className="mg-lede">
                Your prompt is cheap. The answer isn&apos;t.
              </p>
            </div>

            <div className="mg-right">
              <div className="mg-keys">
                <ModelKeys
                  value={modelId}
                  onChange={setModelId}
                  ids={HERO_MODEL_IDS}
                />
              </div>

              <NumberFlowGroup>
                <div className="mg-card">
                  <div className="mg-reply-share">
                    <NumberFlow
                      value={bill.replyShare}
                      locales="en-IN"
                      format={PCT_FORMAT}
                      animated={!reduced}
                      className="mg-reply-pct mg-fig font-mono font-medium tabular-nums text-rep"
                    />
                    <span className="mg-reply-phrase">
                      of the bill is the reply
                    </span>
                  </div>

                  <motion.div
                    className="mg-stacks"
                    initial={reduced ? false : "hidden"}
                    whileInView={reduced ? undefined : "shown"}
                    viewport={{ once: true, amount: 0.35 }}
                    variants={stackGridVariants}
                    onViewportEnter={() => {
                      if (!reduced) setStacksInView(true);
                    }}
                  >
                    {PART_KEYS.map((part) => (
                      <StackColumn
                        key={part}
                        part={part}
                        count={blocksByPart[part]}
                        reduced={reduced}
                        stacksRevealed={stacksInView}
                      />
                    ))}
                  </motion.div>
                </div>

                <div className="mg-labels">
                  {PART_KEYS.map((part) => (
                    <div key={part} className="mg-label-col">
                      <p className="mg-label-name">{PART_LABEL[part]}</p>
                      <p className="mg-label-tokens">
                        {tokenCount(part)} tokens
                      </p>
                      <NumberFlow
                        value={bill.parts[part].inr}
                        locales="en-IN"
                        format={INR_FORMAT}
                        animated={!reduced}
                        className="mg-label-inr mg-fig font-mono font-medium tabular-nums"
                      />
                    </div>
                  ))}
                </div>
              </NumberFlowGroup>

              <p className="mg-footnote">
                Stack height shows monthly cost on {model.name}. {dayLabel}{" "}
                requests a day.
              </p>
            </div>
          </div>
        </Container>
      </section>
    </MotionConfig>
  );
}