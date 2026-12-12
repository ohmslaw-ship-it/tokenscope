"use client";

import NumberFlow from "@number-flow/react";
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "motion/react";
import {
  useCallback,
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

type Phase = "static" | "zero" | "live";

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
  const [phase, setPhase] = useState<Phase>("static");
  const reducedMotion = usePrefersReducedMotion();

  const initialWidths = breakdowns[defaultModelId].widths;
  const width0 = useMotionValue(initialWidths[0]);
  const width1 = useMotionValue(initialWidths[1]);
  const width2 = useMotionValue(initialWidths[2]);
  const width3 = useMotionValue(initialWidths[3]);
  const widthMvs = [width0, width1, width2, width3] as const;

  const widthControlsRef = useRef<AnimationPlaybackControls[]>([]);
  const introControlsRef = useRef<AnimationPlaybackControls[]>([]);
  const phaseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const introStartedRef = useRef(false);

  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const statementRef = useRef<HTMLParagraphElement>(null);
  const introRefs = useRef<(HTMLElement | null)[]>([]);

  const active = breakdowns[activeModelId];
  const flowValue = phase === "zero" ? 0 : active.total;
  const flowReply = phase === "zero" ? 0 : active.reply.cost;
  const flowAnimated = phase === "live" && !reducedMotion;

  const partFlowValue = (cost: number) => (phase === "zero" ? 0 : cost);
  const partFlowShare = (share: number) => (phase === "zero" ? 0 : share / 100);

  const srOnlySentence = `${formatInrPlain(active.reply.cost)} of ${formatInrPlain(active.total)} a month goes to the reply.`;

  const registerIntro = useCallback((index: number, el: HTMLElement | null) => {
    introRefs.current[index] = el;
  }, []);

  const stopWidthAnimations = () => {
    widthControlsRef.current.forEach((c) => c.stop());
    widthControlsRef.current = [];
  };

  const stopIntroAnimations = () => {
    introControlsRef.current.forEach((c) => c.stop());
    introControlsRef.current = [];
    if (phaseTimerRef.current) {
      clearTimeout(phaseTimerRef.current);
      phaseTimerRef.current = null;
    }
  };

  const animateWidthsTo = (targets: [number, number, number, number], duration: number, ease: [number, number, number, number]) => {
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
    if (introStartedRef.current) return;
    introStartedRef.current = true;

    const targets = breakdowns[defaultModelId].widths;

    if (reducedMotion) {
      const phaseTimer = window.setTimeout(() => setPhase("live"), 0);
      widthMvs.forEach((mv, i) => mv.set(targets[i]));
      if (line1Ref.current) line1Ref.current.style.transform = "none";
      if (line2Ref.current) line2Ref.current.style.transform = "none";
      if (labelsRef.current) labelsRef.current.style.opacity = "1";
      if (statementRef.current) statementRef.current.style.opacity = "1";
      introRefs.current.forEach((el) => {
        if (el) el.style.opacity = "1";
      });
      return () => clearTimeout(phaseTimer);
    }

    const zeroTimer = window.setTimeout(() => setPhase("zero"), 0);
    widthMvs.forEach((mv) => mv.set(0));

    const line1 = line1Ref.current;
    const line2 = line2Ref.current;
    if (line1 && line2) {
      introControlsRef.current.push(
        animate(
          line1,
          { transform: "translateY(0)" },
          { duration: 0.75, ease: INTRO_EASE },
        ),
        animate(
          line2,
          { transform: "translateY(0)" },
          { duration: 0.75, delay: 0.09, ease: INTRO_EASE },
        ),
      );
    }

    introControlsRef.current.push(
      animate(width0, targets[0], { duration: 0.4, delay: 0.4, ease: INTRO_EASE }),
      animate(width1, targets[1], { duration: 0.4, delay: 0.46, ease: INTRO_EASE }),
      animate(width2, targets[2], { duration: 0.4, delay: 0.52, ease: INTRO_EASE }),
      animate(width3, targets[3], { duration: 1.0, delay: 0.5, ease: REPLY_EASE }),
    );

    if (labelsRef.current) {
      introControlsRef.current.push(
        animate(labelsRef.current, { opacity: 1 }, { duration: 0.4, delay: 1.0 }),
      );
    }
    if (statementRef.current) {
      introControlsRef.current.push(
        animate(
          statementRef.current,
          { opacity: 1 },
          { duration: 0.35, delay: 1.05 },
        ),
      );
    }

    introRefs.current.forEach((el, index) => {
      if (!el) return;
      introControlsRef.current.push(
        animate(
          el,
          { opacity: 1 },
          { duration: 0.5, delay: 1.3 + 0.03 * index },
        ),
      );
    });

    phaseTimerRef.current = setTimeout(() => setPhase("live"), 1050);

    return () => {
      clearTimeout(zeroTimer);
      stopIntroAnimations();
      stopWidthAnimations();
    };
    // Intro runs once on mount; preset props are stable server values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  const modelRowIntroStart = 1;

  return (
    <section className="pt-[36px] md:pt-[60px]">
      <noscript>
        <style>
          {"[data-intro]{opacity:1!important}.hero-line-inner{transform:none!important}"}
        </style>
      </noscript>
      <Container>
        <span className="sr-only">{srOnlySentence}</span>

        <h1 className="text-[50px] font-medium leading-[0.98] tracking-[-0.045em] text-ink max-[700px]:text-balance md:text-[88px] md:tracking-[-0.05em]">
          <span className="block overflow-hidden pb-[.12em] -mb-[.12em]">
            <span
              ref={line1Ref}
              className="hero-line-inner block max-[700px]:text-balance"
              style={{ transform: "translateY(108%)" }}
            >
              Most of your AI bill
            </span>
          </span>
          <span className="block overflow-hidden pb-[.12em] -mb-[.12em]">
            <span
              ref={line2Ref}
              className="hero-line-inner block max-[700px]:text-balance"
              style={{ transform: "translateY(108%)" }}
            >
              is the reply.
            </span>
          </span>
        </h1>

        <p
          ref={statementRef}
          aria-hidden
          data-intro
          className="mt-5 text-[27px] font-medium leading-[1.15] tracking-[-0.025em] text-muted max-[700px]:mt-5 md:mt-[26px] md:text-[48px] md:tracking-[-0.035em]"
          style={{ opacity: 0 }}
        >
          <NumberFlow
            value={flowReply}
            locales="en-IN"
            format={INR_FORMAT}
            animated={flowAnimated}
            className="text-money"
            style={NUMBER_FLOW_MASK}
          />{" "}
          of{" "}
          <NumberFlow
            value={flowValue}
            locales="en-IN"
            format={INR_FORMAT}
            animated={flowAnimated}
            className="text-money"
            style={NUMBER_FLOW_MASK}
          />{" "}
          a month goes to the reply.
        </p>

        <div className="mt-10 flex h-10 gap-[3px] md:mt-[60px] md:h-14">
          <MotionWidthSlot percent={width0} className="bg-ink" />
          <MotionWidthSlot percent={width1} className="bg-ink/55" />
          <MotionWidthSlot percent={width2} className="bg-ink/28" />
          <MotionWidthSlot percent={width3} className="bg-money" />
        </div>

        <div
          ref={labelsRef}
          className="relative mt-3.5 flex h-[70px] gap-[3px] max-[1100px]:h-[92px]"
          style={{ opacity: 0 }}
        >
          <MotionWidthSlot percent={width0}>
            <div className="absolute left-0 top-0 max-[1100px]:top-[26px]">
              <PartLabel
                name="System"
                share={partFlowShare(active.system.share)}
                cost={partFlowValue(active.system.cost)}
                animated={flowAnimated}
              />
              <PartLabel
                name="Examples"
                share={partFlowShare(active.examples.share)}
                cost={partFlowValue(active.examples.cost)}
                animated={flowAnimated}
              />
              <PartLabel
                name="User"
                share={partFlowShare(active.user.share)}
                cost={partFlowValue(active.user.cost)}
                animated={flowAnimated}
              />
            </div>
          </MotionWidthSlot>
          <MotionWidthSlot percent={width1} />
          <MotionWidthSlot percent={width2} />
          <MotionWidthSlot percent={width3}>
            <div className="absolute left-0 top-0 whitespace-nowrap text-[15px] leading-[22px] text-muted">
              <span className="mr-1.5 font-medium text-ink">Reply</span>
              <NumberFlow
                value={partFlowShare(active.reply.share)}
                locales="en-IN"
                format={PCT_FORMAT}
                animated={flowAnimated}
              />{" "}
              ·{" "}
              <NumberFlow
                value={partFlowValue(active.reply.cost)}
                locales="en-IN"
                format={INR_FORMAT}
                animated={flowAnimated}
                className="text-money"
              />
            </div>
          </MotionWidthSlot>
        </div>

        <div className="mt-7 flex flex-col gap-2.5 border-t border-line pt-[18px] max-[700px]:mt-7 max-[700px]:gap-2.5 md:mt-11 md:flex-row md:items-baseline md:gap-7 md:pt-6">
          <p
            ref={(el) => registerIntro(0, el)}
            data-intro
            className="flex-none text-[15px] text-muted"
            style={{ opacity: 0 }}
          >
            Same prompt on
          </p>
          <div
            role="group"
            aria-label="Model"
            className="flex min-w-0 gap-[22px] overflow-x-auto [scrollbar-width:none] max-[700px]:w-full [&::-webkit-scrollbar]:hidden md:gap-7"
          >
            {models.map((model, index) => (
              <button
                key={model.id}
                ref={(el) => registerIntro(modelRowIntroStart + index, el)}
                type="button"
                data-intro
                aria-pressed={model.id === activeModelId}
                onClick={() => selectModel(model.id)}
                className={`flex-none border-b border-transparent pb-1.5 pt-1 text-[15px] text-muted transition-[color,border-color] duration-200 hover:text-ink md:text-base ${
                  model.id === activeModelId
                    ? "border-ink text-ink"
                    : ""
                }`}
                style={{ opacity: 0 }}
              >
                {model.name}
              </button>
            ))}
          </div>
        </div>

        <p
          ref={(el) => registerIntro(modelRowIntroStart + models.length, el)}
          data-intro
          className="max-w-[640px] pt-8 text-[17px] leading-[1.45] text-muted max-[700px]:pt-8 md:pt-[52px] md:text-xl"
          style={{ opacity: 0 }}
        >
          Tokenscope shows what a prompt really costs per month, part by part,
          across eight models.
        </p>
      </Container>
    </section>
  );
}

function PartLabel({
  name,
  share,
  cost,
  animated,
}: {
  name: string;
  share: number;
  cost: number;
  animated: boolean;
}) {
  return (
    <p className="whitespace-nowrap text-[15px] leading-[22px] text-muted">
      <span className="mr-1.5 font-medium text-ink">{name}</span>
      <NumberFlow
        value={share}
        locales="en-IN"
        format={PCT_FORMAT}
        animated={animated}
      />{" "}
      ·{" "}
      <NumberFlow
        value={cost}
        locales="en-IN"
        format={INR_FORMAT}
        animated={animated}
        className="text-money"
      />
    </p>
  );
}