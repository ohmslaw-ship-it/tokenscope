"use client";

import { motion, MotionConfig } from "motion/react";

import { Container } from "@/components/landing/Container";
import { TokenBox } from "@/components/landing/TokenBox";
import { useLiveTiles } from "@/components/landing/useLiveTiles";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { HeroPreset } from "@/lib/heroPreset";

const INTRO_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const HEADLINE_DESKTOP = ["See what your prompt", "really costs."] as const;

export function Hero(props: HeroPreset) {
  const live = useLiveTiles(props.fields);
  const reduced = usePrefersReducedMotion();

  return (
    <MotionConfig reducedMotion="user">
      <noscript>
        <style>{".hero-intro{opacity:1!important;transform:none!important}"}</style>
      </noscript>
      <section className="pt-12 pb-24 max-[700px]:pt-7 max-[700px]:pb-16">
        <Container>
          <h1 className="-ml-[0.04em] text-[44px] font-medium leading-[0.98] tracking-[-0.04em] text-ink text-balance max-[700px]:text-balance md:text-[72px] md:tracking-[-0.045em]">
            <span className="hidden md:block">
              {HEADLINE_DESKTOP.map((line, i) => (
                <span
                  key={line}
                  className="block overflow-hidden pb-[.12em] -mb-[.12em]"
                >
                  <motion.span
                    className="hero-intro block"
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
            </span>
            <span className="block overflow-hidden pb-[.12em] -mb-[.12em] md:hidden">
              <motion.span
                className="hero-intro block text-balance"
                initial={{ y: "108%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.75, ease: INTRO_EASE }}
              >
                See what your prompt really costs.
              </motion.span>
            </span>
          </h1>

          <motion.p
            className="hero-intro mt-[14px] max-w-[560px] text-[17px] leading-[1.45] text-muted max-[700px]:mt-[14px] md:mt-[18px] md:text-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.35 }}
          >
            Tokenscope shows what a prompt really costs per month, part by part,
            across the models you would actually use.
          </motion.p>

          <motion.div
            className="hero-intro mt-7 md:mt-9"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: INTRO_EASE, delay: 0.5 }}
          >
            <TokenBox
              fields={props.fields}
              texts={live.texts}
              tiles={live.tiles}
              counts={live.counts}
              ready={live.ready}
              setText={live.setText}
              edited={live.edited}
              reset={live.reset}
              replyTokens={props.replyTokens}
              requestsPerDay={props.requestsPerDay}
              animated={!reduced}
            />
          </motion.div>
          {/* BILL: prompt 03b mounts the bill block here */}
        </Container>
      </section>
    </MotionConfig>
  );
}