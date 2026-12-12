"use client";

import NumberFlow from "@number-flow/react";
import {
  animate,
  motion,
  MotionConfig,
  useMotionValue,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "motion/react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";

import { Container } from "@/components/landing/Container";
import { models, defaultModelId, type ModelDefinition } from "@/data/models";
import type { HeroPreset } from "@/lib/heroPreset";
import {
  inputSectionShare,
  monthlyCostInr,
  monthlyUSD,
  requestCostParts,
  usdToInr,
} from "@/lib/cost";

const INR_FORMAT = {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
} as const;

const PCT_FORMAT = {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
} as const;

const NUMBER_FLOW_MASK: CSSProperties = {
  "--number-flow-mask-height": "0.15em",
} as CSSProperties;

const INTRO_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const REPLY_EASE: [number, number, number, number] = [0.33, 1, 0.68, 1];
const SWITCH_EASE: [number, number, number, number] = [0.65, 0, 0.35, 1];

const HEADLINE_LINES = ["Most of your AI bill", "is the reply."] as const;

type PartLine = { share: number; cost: number };

type ModelBreakdown = {
  total: number;
  widths: [number, number, number, number];
  system: PartLine;
  examples: PartLine;
  user: PartLine;
  reply: PartLine;
};

function formatInrPlain(value: number): string {
  return new Intl.NumberFormat("en-IN", INR_FORMAT).format(value);
}

function inrWidthCh(value: number): string {
  return `${formatInrPlain(value).length}ch`;
}

function pctWidthCh(ratio: number): string {
  const formatted = new Intl.NumberFormat("en-IN", PCT_FORMAT).format(ratio);
  return `${formatted.length}ch`;
}

const TABULAR_NUMS: CSSProperties = {
  fontVariantNumeric: "tabular-nums",
};

function computeBreakdown(
  model: ModelDefinition,
  preset: HeroPreset,
): ModelBreakdown {
  const { systemTokens, exampleTokens, userTokens, replyTokens, requestsPerDay } =
    preset;
  const input = systemTokens + exampleTokens + userTokens;
  const parts = requestCostParts(model, input, replyTokens);
  const inr = (usd: number) =>
    Math.round(usdToInr(monthlyUSD(usd, requestsPerDay)));

  const systemShare = inputSectionShare(parts, systemTokens, input);
  const examplesShare = inputSectionShare(parts, exampleTokens, input);
  const userShare = inputSectionShare(parts, userTokens, input);
  const replyShare = parts.replyShare;

  return {
    total: monthlyCostInr(model, input, replyTokens, requestsPerDay),
    widths: [
      systemShare * 100,
      examplesShare * 100,
      userShare * 100,
      replyShare * 100,
    ],
    system: {
      share: systemShare * 100,
      cost: inr(parts.totalUsd * systemShare),
    },
    examples: {
      share: examplesShare * 100,
      cost: inr(parts.totalUsd * examplesShare),
    },
    user: {
      share: userShare * 100,
      cost: inr(parts.totalUsd * userShare),
    },
    reply: {
      share: replyShare * 100,
      cost: inr(parts.outputUsd),
    },
  };
}

function MotionWidthSlot({
  percent,
  className,
  children,
}: {
  percent: MotionValue<number>;
  className?: string;
  children?: React.ReactNode;
}) {
  const width = useTransform(
    percent,
    (v) => `calc((100% - 9px) * ${v / 100})`,
  );
  return (
    <motion.div
      className={`relative flex-none h-full ${className ?? ""}`}
      style={{ width }}
    >
      {children}
    </motion.div>
  );
}

function subscribeReducedMotion(onChange: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false,
  );
}

export function Hero(props: HeroPreset) {
  const breakdowns = useMemo(() => {
    const map: Record<string, ModelBreakdown> = {};
    for (const model of models) {
      map[model.id] = computeBreakdown(model, props);
    }
    return map;
  }, [props]);

  const [activeModelId, setActiveModelId] = useState(defaultModelId);
  const [fromZero, setFromZero] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  const finalWidths = breakdowns[defaultModelId].widths;
  const width0 = useMotionValue(finalWidths[0]);
  const width1 = useMotionValue(finalWidths[1]);
  const width2 = useMotionValue(finalWidths[2]);
  const width3 = useMotionValue(finalWidths[3]);
  const widthMvs = [width0, width1, width2, width3] as const;

  const widthControlsRef = useRef<AnimationPlaybackControls[]>([]);

  const active = breakdowns[activeModelId];
  const flowValue = fromZero ? 0 : active.total;
  const flowReply = fromZero ? 0 : active.reply.cost;
  const flowAnimated = !fromZero && !reducedMotion;

  const partFlowValue = (cost: number) => (fromZero ? 0 : cost);
  const partFlowShare = (share: number) => (fromZero ? 0 : share / 100);

  const srOnlySentence = `${formatInrPlain(active.reply.cost)} of ${formatInrPlain(active.total)} a month goes to the reply.`;

  const stopWidthAnimations = () => {
    widthControlsRef.current.forEach((c) => c.stop());
    widthControlsRef.current = [];
  };

  const animateWidthsTo = (
    targets: [number, number, number, number],
    duration: number,
    ease: [number, number, number, number],
  ) => {
    stopWidthAnimations();
    widthControlsRef.current = widthMvs.map((mv, i) =>
      animate(mv, targets[i], { duration, ease }),
    );
  };

  const selectModel = (id: string) => {
    if (id === activeModelId) return;
    setActiveModelId(id);
    const next = breakdowns[id].widths;
    if (reducedMotion) {
      widthMvs.forEach((mv, i) => mv.set(next[i]));
      return;
    }
    animateWidthsTo(next, 0.6, SWITCH_EASE);
  };

  useEffect(() => {
    if (reducedMotion) return;

    const targets = breakdowns[defaultModelId].widths;
    widthMvs.forEach((mv) => mv.set(0));

    const introWidthControls = [
      animate(width0, targets[0], {
        duration: 0.4,
        delay: 0.4,
        ease: INTRO_EASE,
      }),
      animate(width1, targets[1], {
        duration: 0.4,
        delay: 0.46,
        ease: INTRO_EASE,
      }),
      animate(width2, targets[2], {
        duration: 0.4,
        delay: 0.52,
        ease: INTRO_EASE,
      }),
      animate(width3, targets[3], {
        duration: 1.0,
        delay: 0.5,
        ease: REPLY_EASE,
      }),
    ];

    const zeroTimer = window.setTimeout(() => setFromZero(true), 0);
    const numberTimer = window.setTimeout(() => setFromZero(false), 1050);

    return () => {
      introWidthControls.forEach((c) => c.stop());
      widthMvs.forEach((mv, i) => mv.set(targets[i]));
      clearTimeout(zeroTimer);
      clearTimeout(numberTimer);
      setFromZero(false);
    };
    // Intro runs once on mount; preset props are stable server values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <section className="pt-[36px] md:pt-[60px]">
        <Container>
          <span className="sr-only">{srOnlySentence}</span>

          <h1 className="text-[50px] font-medium leading-[0.98] tracking-[-0.045em] text-ink max-[700px]:text-balance md:text-[88px] md:tracking-[-0.05em]">
            {HEADLINE_LINES.map((line, i) => (
              <span
                key={line}
                className="block overflow-hidden pb-[.12em] -mb-[.12em]"
              >
                <motion.span
                  className="block max-[700px]:text-balance"
                  initial={{ y: "108%" }}
                  animate={{ y: 0 }}
                  transition={{
                    duration: 0.75,
                    ease: INTRO_EASE,
                    delay: i * 0.09,
                  }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            aria-hidden
            className="mt-5 text-[27px] font-medium leading-[1.15] tracking-[-0.025em] text-muted max-[700px]:mt-5 md:mt-[26px] md:text-[48px] md:tracking-[-0.035em]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35, delay: 1.05 }}
          >
            <span
              className="inline-block text-right tabular-nums"
              style={{ minWidth: inrWidthCh(active.reply.cost) }}
            >
              <NumberFlow
                value={flowReply}
                locales="en-IN"
                format={INR_FORMAT}
                animated={flowAnimated}
                className="text-money"
                style={{ ...NUMBER_FLOW_MASK, ...TABULAR_NUMS }}
              />
            </span>{" "}
            of{" "}
            <span
              className="inline-block text-right tabular-nums"
              style={{ minWidth: inrWidthCh(active.total) }}
            >
              <NumberFlow
                value={flowValue}
                locales="en-IN"
                format={INR_FORMAT}
                animated={flowAnimated}
                className="text-money"
                style={{ ...NUMBER_FLOW_MASK, ...TABULAR_NUMS }}
              />
            </span>{" "}
            a month goes to the reply.
          </motion.p>

          <div className="mt-10 flex h-10 gap-[3px] md:mt-[60px] md:h-14">
            <MotionWidthSlot percent={width0} className="bg-ink" />
            <MotionWidthSlot percent={width1} className="bg-ink/55" />
            <MotionWidthSlot percent={width2} className="bg-ink/28" />
            <MotionWidthSlot percent={width3} className="bg-money" />
          </div>

          <motion.div
            className="relative mt-3.5 flex h-[76px] gap-[3px] max-[1100px]:h-[100px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 1.0 }}
          >
            <MotionWidthSlot percent={width0}>
              <div className="absolute left-0 top-0 max-[1100px]:top-[26px]">
                <PartLabel
                  name="System"
                  share={partFlowShare(active.system.share)}
                  cost={partFlowValue(active.system.cost)}
                  shareRatio={active.system.share / 100}
                  finalCost={active.system.cost}
                  animated={flowAnimated}
                />
                <PartLabel
                  name="Examples"
                  share={partFlowShare(active.examples.share)}
                  cost={partFlowValue(active.examples.cost)}
                  shareRatio={active.examples.share / 100}
                  finalCost={active.examples.cost}
                  animated={flowAnimated}
                />
                <PartLabel
                  name="User"
                  share={partFlowShare(active.user.share)}
                  cost={partFlowValue(active.user.cost)}
                  shareRatio={active.user.share / 100}
                  finalCost={active.user.cost}
                  animated={flowAnimated}
                />
              </div>
            </MotionWidthSlot>
            <MotionWidthSlot percent={width1} />
            <MotionWidthSlot percent={width2} />
            <MotionWidthSlot percent={width3}>
              <div className="absolute left-0 top-0 whitespace-nowrap text-[14px] leading-[21px] text-muted md:text-base md:leading-6">
                <span className="mr-1.5 font-medium text-ink">Reply</span>
                <span
                  className="inline-block text-right tabular-nums"
                  style={{
                    minWidth: pctWidthCh(active.reply.share / 100),
                  }}
                >
                  <NumberFlow
                    value={partFlowShare(active.reply.share)}
                    locales="en-IN"
                    format={PCT_FORMAT}
                    animated={flowAnimated}
                    className="font-medium text-money"
                    style={TABULAR_NUMS}
                  />
                </span>{" "}
                ·{" "}
                <span
                  className="inline-block text-right tabular-nums"
                  style={{ minWidth: inrWidthCh(active.reply.cost) }}
                >
                  <NumberFlow
                    value={partFlowValue(active.reply.cost)}
                    locales="en-IN"
                    format={INR_FORMAT}
                    animated={flowAnimated}
                    className="font-medium text-money"
                    style={TABULAR_NUMS}
                  />
                </span>
              </div>
            </MotionWidthSlot>
          </motion.div>

          <div className="mt-7 flex flex-col gap-2.5 border-t border-line pt-[18px] max-[700px]:mt-7 max-[700px]:gap-2.5 md:mt-11 md:flex-row md:items-baseline md:gap-7 md:pt-6">
            <motion.p
              className="flex-none text-[15px] text-muted"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 1.3 }}
            >
              Same prompt on
              <span className="ml-2 text-ink" aria-hidden>
                →
              </span>
            </motion.p>
            <div
              role="group"
              aria-label="Model"
              className="flex min-w-0 gap-[22px] overflow-x-auto [scrollbar-width:none] max-[700px]:w-full [&::-webkit-scrollbar]:hidden md:gap-7"
            >
              {models.map((model, index) => (
                <motion.button
                  key={model.id}
                  type="button"
                  aria-pressed={model.id === activeModelId}
                  onClick={() => selectModel(model.id)}
                  className={`flex-none cursor-pointer border-b-2 border-transparent pb-1.5 pt-1 text-[15px] text-muted transition-[color,border-color] duration-200 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink md:text-[17px] ${
                    model.id === activeModelId
                      ? "border-ink font-medium text-ink"
                      : ""
                  }`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 1.3 + 0.03 * (index + 1) }}
                >
                  {model.name}
                </motion.button>
              ))}
            </div>
          </div>

          <motion.p
            className="max-w-[640px] pt-8 text-[17px] leading-[1.45] text-muted max-[700px]:pt-8 md:pt-[52px] md:text-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{
              duration: 0.5,
              delay: 1.3 + 0.03 * (models.length + 1),
            }}
          >
            Tokenscope shows what a prompt really costs per month, part by part,
            across eight models.
          </motion.p>
        </Container>
      </section>
    </MotionConfig>
  );
}

function PartLabel({
  name,
  share,
  cost,
  shareRatio,
  finalCost,
  animated,
}: {
  name: string;
  share: number;
  cost: number;
  shareRatio: number;
  finalCost: number;
  animated: boolean;
}) {
  return (
    <p className="whitespace-nowrap text-[14px] leading-[21px] text-muted md:text-base md:leading-6">
      <span className="mr-1.5 font-medium text-ink">{name}</span>
      <span
        className="inline-block text-right tabular-nums"
        style={{ minWidth: pctWidthCh(shareRatio) }}
      >
        <NumberFlow
          value={share}
          locales="en-IN"
          format={PCT_FORMAT}
          animated={animated}
          style={TABULAR_NUMS}
        />
      </span>{" "}
      ·{" "}
      <span
        className="inline-block text-right tabular-nums"
        style={{ minWidth: inrWidthCh(finalCost) }}
      >
        <NumberFlow
          value={cost}
          locales="en-IN"
          format={INR_FORMAT}
          animated={animated}
          style={TABULAR_NUMS}
        />
      </span>
    </p>
  );
}