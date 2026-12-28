"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useState } from "react";

import type { SectionId } from "@/data/sample";
import {
  buildAppShareUrl,
  type AppShareTexts,
} from "@/lib/appShareUrl";
import type { CostCurrency } from "@/lib/cost";

type CopyState = "idle" | "copied" | "copiedNoPrompt";

type AppCopyShareLinkProps = {
  modelId: string;
  requestsPerDay: number;
  replyTokens: number;
  currency: CostCurrency;
  texts: AppShareTexts;
  presetId: string;
};

const LABELS: Record<CopyState, string> = {
  idle: "Copy link",
  copied: "Link copied",
  copiedNoPrompt: "Link copied (without prompt)",
};

export function AppCopyShareLink({
  modelId,
  requestsPerDay,
  replyTokens,
  currency,
  texts,
  presetId,
}: AppCopyShareLinkProps) {
  const reduced = useReducedMotion();
  const [state, setState] = useState<CopyState>("idle");

  useEffect(() => {
    if (state === "idle") return;
    const t = window.setTimeout(() => setState("idle"), 1600);
    return () => window.clearTimeout(t);
  }, [state]);

  const onCopy = useCallback(async () => {
    const { url, promptIncluded } = buildAppShareUrl({
      modelId,
      requestsPerDay,
      replyTokens,
      currency,
      texts,
      presetId,
      origin: window.location.origin,
    });
    try {
      await navigator.clipboard.writeText(url);
      setState(promptIncluded ? "copied" : "copiedNoPrompt");
    } catch {
      setState("idle");
    }
  }, [currency, modelId, presetId, replyTokens, requestsPerDay, texts]);

  const label = LABELS[state];

  return (
    <button
      type="button"
      className="ts-btn ts-btn--quiet"
      onClick={onCopy}
      aria-live="polite"
    >
      <span className="ap-share-btn-inner">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={label}
            className="ap-share-btn-label"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
          >
            {label}
          </motion.span>
        </AnimatePresence>
      </span>
    </button>
  );
}

export function textsRecordFromSections(
  sections: { id: SectionId; text: string }[],
): AppShareTexts {
  const out = {} as AppShareTexts;
  for (const s of sections) {
    out[s.id] = s.text;
  }
  return out;
}