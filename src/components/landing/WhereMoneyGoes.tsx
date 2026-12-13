"use client";

import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PointerEvent,
} from "react";

import { Container } from "@/components/landing/Container";
import { defaultModelId, getModelById } from "@/data/models";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { billFor, HERO_MODEL_IDS } from "@/lib/heroBill";
import type { HeroField, HeroPreset } from "@/lib/heroPreset";

const STRIP_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/** HERO_MODEL_IDS with Hydrogen before Grok (Hydrogen costs more per month). */
const ROW_ORDER: string[] = [
  HERO_MODEL_IDS[0],
  HERO_MODEL_IDS[1],
  HERO_MODEL_IDS[2],
  HERO_MODEL_IDS[4],
  HERO_MODEL_IDS[3],
  HERO_MODEL_IDS[5],
];

const PART_KEYS = ["system", "examples", "user", "reply"] as const;
type PartKey = (typeof PART_KEYS)[number];

const PART_LABEL: Record<PartKey, string> = {
  system: "System",
  examples: "Examples",
  user: "User",
  reply: "Reply",
};

const SEG_CLASS: Record<PartKey, string> = {
  system: "rk-seg--sys",
  examples: "rk-seg--ex",
  user: "rk-seg--usr",
  reply: "rk-seg--rep",
};

const INR_FORMAT = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const PCT_FORMAT = new Intl.NumberFormat("en-IN", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const rowsVariants = {
  hidden: {},
  shown: {
    transition: { staggerChildren: 0.06 },
  },
};

const rowVariants = {
  hidden: {},
  shown: {},
};

const fillVariants = {
  hidden: { scaleX: 0 },
  shown: {
    scaleX: 1,
    transition: { duration: 0.55, ease: STRIP_EASE },
  },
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

type TipState = {
  x: number;
  y: number;
  below: boolean;
  text: string;
} | null;

export function WhereMoneyGoes(props: HeroPreset) {
  const reduced = usePrefersReducedMotion();
  const [selectedId, setSelectedId] = useState(defaultModelId);
  const [tip, setTip] = useState<TipState>(null);

  const counts = useMemo(() => presetCounts(props.fields), [props.fields]);

  const rows = useMemo(() => {
    const astra = getModelById("gpt-6.3-astra");
    const astraBill = billFor(
      astra,
      counts,
      props.replyTokens,
      props.requestsPerDay,
    );
    const astraTotal =
      astraBill.parts.system.usd +
      astraBill.parts.examples.usd +
      astraBill.parts.user.usd +
      astraBill.parts.reply.usd;

    const rowData = ROW_ORDER.map((id) => {
      const model = getModelById(id);
      const bill = billFor(
        model,
        counts,
        props.replyTokens,
        props.requestsPerDay,
      );
      const totalUsd =
        bill.parts.system.usd +
        bill.parts.examples.usd +
        bill.parts.user.usd +
        bill.parts.reply.usd;
      const stripPct =
        astraTotal > 0 ? (totalUsd / astraTotal) * 100 : 0;
      return { id, model, bill, stripPct };
    });

    return rowData;
  }, [counts, props.replyTokens, props.requestsPerDay]);

  const selected = useMemo(
    () => rows.find((r) => r.id === selectedId) ?? rows[2],
    [rows, selectedId],
  );

  const clearTip = useCallback(() => setTip(null), []);

  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (typeof window !== "undefined" && window.matchMedia("(hover: none)").matches) {
        return;
      }
      const seg = (e.target as HTMLElement).closest("[data-seg]");
      if (!seg) {
        setTip(null);
        return;
      }
      const modelId = seg.getAttribute("data-model");
      const part = seg.getAttribute("data-part") as PartKey | null;
      if (!modelId || !part || !PART_LABEL[part]) {
        setTip(null);
        return;
      }
      const row = rows.find((r) => r.id === modelId);
      if (!row) {
        setTip(null);
        return;
      }
      const rect = seg.getBoundingClientRect();
      const gap = 8;
      const aboveY = rect.top - gap;
      const below = aboveY < gap;
      const y = below ? rect.bottom + gap : rect.top - gap;
      let x = rect.left + rect.width / 2;
      const pad = 8;
      x = Math.min(Math.max(x, pad), window.innerWidth - pad);
      const inr = row.bill.parts[part].inr;
      setTip({
        x,
        y,
        below,
        text: `${PART_LABEL[part]} · ${INR_FORMAT.format(inr)} /mo`,
      });
    },
    [rows],
  );

  useEffect(() => {
    const onScroll = () => clearTip();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [clearTip]);

  return (
    <MotionConfig reducedMotion="user">
      <noscript>
        <style>{`.rk-fill{transform:none!important}`}</style>
      </noscript>
      <section id="how" className="rk-section">
        <Container>
          <h2 className="rk-h2">Where the money goes</h2>
          <p className="rk-lede">
            The reply is most of the bill, on every model.
          </p>

          <motion.div
            className="rk-rows"
            initial={reduced ? false : "hidden"}
            whileInView={reduced ? undefined : "shown"}
            viewport={{ once: true, amount: 0.3 }}
            variants={rowsVariants}
            onPointerMove={onPointerMove}
            onPointerLeave={clearTip}
          >
            {rows.map((row) => {
              const pressed = selectedId === row.id;
              return (
                <motion.button
                  key={row.id}
                  type="button"
                  className="rk-row"
                  data-pressed={pressed ? "" : undefined}
                  aria-pressed={pressed}
                  variants={rowVariants}
                  onClick={() => setSelectedId(row.id)}
                >
                  <div className="rk-row-ident">
                    <span className="rk-model-name">{row.model.name}</span>
                    <span className="rk-model-total font-mono tabular-nums">
                      {INR_FORMAT.format(row.bill.total)}
                    </span>
                  </div>

                  <div className="rk-strip">
                    <motion.div
                      className="rk-fill"
                      variants={fillVariants}
                      style={{
                        width: `${row.stripPct}%`,
                        transformOrigin: "left",
                      }}
                    >
                      {PART_KEYS.map((part) => (
                        <span
                          key={part}
                          className={`rk-seg ${SEG_CLASS[part]}`}
                          data-seg=""
                          data-model={row.id}
                          data-part={part}
                          style={{ flexGrow: row.bill.parts[part].usd }}
                        />
                      ))}
                    </motion.div>
                  </div>

                  <div className="rk-share font-mono tabular-nums">
                    {PCT_FORMAT.format(row.bill.replyShare)}
                  </div>
                </motion.button>
              );
            })}
          </motion.div>

          <p className="rk-breakdown">
            <span className="rk-breakdown-model">{selected.model.name}</span>
            {PART_KEYS.map((part) => (
              <span key={part} className="rk-breakdown-item">
                <span
                  className={`rk-swatch ${SEG_CLASS[part]}`}
                  aria-hidden
                />
                <span className="rk-breakdown-part">{PART_LABEL[part]}</span>
                <span className="rk-breakdown-inr font-mono tabular-nums">
                  {INR_FORMAT.format(selected.bill.parts[part].inr)}
                </span>
              </span>
            ))}
          </p>
        </Container>
      </section>

      <AnimatePresence>
        {tip ? (
          <motion.div
            className="rk-tip"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.08 }}
            style={{
              left: tip.x,
              top: tip.y,
              transform: `translate(-50%, ${tip.below ? "0" : "-100%"})`,
            }}
          >
            {tip.text}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </MotionConfig>
  );
}