"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

import type { SectionId } from "@/data/sample";

import { EditablePromptSection } from "@/components/PromptDocument";
import {
  appStartPresets,
  BLANK_PRESET_ID,
} from "@/data/sample";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { TokenizedSection } from "@/hooks/useTokens";
import { MOTION_EASE } from "@/lib/motionEase";
import { charRangesToTokenIndices, type Suggestion } from "@/lib/trim";

function formatCount(value: number): string {
  return new Intl.NumberFormat("en-IN").format(value);
}

function exampleTitle(
  presetId: string,
  section: TokenizedSection,
  fallback: string,
): string {
  if (presetId === BLANK_PRESET_ID) return fallback;
  const match = section.text.match(/^Example\s+\d+\s*[-–—]\s*([^.!\n]+)/i);
  if (match) {
    const raw = match[1]!.trim();
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }
  if (/^Example\s+\d+$/i.test(section.label)) {
    return fallback;
  }
  return section.label;
}

function initialExampleOpen(presetId: string): Record<string, boolean> {
  const open = presetId === BLANK_PRESET_ID;
  return { example1: open, example2: open };
}

const collapseTransition = {
  duration: 0.25,
  ease: MOTION_EASE,
} as const;

type AppEditorCardProps = {
  sections: TokenizedSection[];
  presetId: string;
  presetEdited: boolean;
  onSelectPreset: (presetId: string) => void;
  onResetSample?: () => void;
  hoveredSuggestion: Suggestion | null;
};

export function AppEditorCard({
  sections,
  presetId,
  presetEdited,
  onSelectPreset,
  onResetSample,
  hoveredSuggestion,
}: AppEditorCardProps) {
  const reduced = usePrefersReducedMotion();
  const [examplesOpen, setExamplesOpen] = useState(() =>
    initialExampleOpen(presetId),
  );

  useEffect(() => {
    setExamplesOpen(initialExampleOpen(presetId));
  }, [presetId]);

  useEffect(() => {
    const sid = hoveredSuggestion?.sectionId;
    if (sid === "example1" || sid === "example2") {
      setExamplesOpen((prev) => ({ ...prev, [sid]: true }));
    }
  }, [hoveredSuggestion]);

  const byId = Object.fromEntries(
    sections.map((section) => [section.id, section]),
  );

  const system = byId.system!;
  const example1 = byId.example1!;
  const example2 = byId.example2!;
  const user = byId.user!;

  const highlightsFor = (section: TokenizedSection) =>
    hoveredSuggestion?.sectionId === section.id
      ? charRangesToTokenIndices(section.tokens, hoveredSuggestion.ranges)
      : undefined;

  const showReset =
    presetEdited && presetId !== BLANK_PRESET_ID && onResetSample;

  const toggleExample = (id: SectionId) => {
    setExamplesOpen((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const exampleRows = [
    { section: example1, fallback: "Example 1" as const },
    { section: example2, fallback: "Example 2" as const },
  ] as const;

  return (
    <article className="ap-editor-card">
      <header className="ap-editor-head">
        <div className="ap-start" role="group" aria-label="Start from">
          {appStartPresets.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className="ap-start-opt"
              aria-pressed={presetId === opt.id}
              onClick={() => onSelectPreset(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {showReset ? (
          <button
            type="button"
            className="ap-text-btn ap-editor-reset"
            onClick={onResetSample}
          >
            Reset to sample
          </button>
        ) : null}
      </header>

      <div className="ap-editor-body">
        <section className="ap-field-block ap-field-block--sys">
          <header className="ap-field-head">
            <span className="ap-label ap-label--sys">System</span>
            <span className="ap-meta">
              {formatCount(system.tokens.length)} tokens
            </span>
          </header>
          <div className="ap-field-content">
            <EditablePromptSection
              text={system.text}
              tokens={system.tokens}
              onTextChange={system.setText}
              trimHighlightIndices={highlightsFor(system)}
              mode="natural"
              placeholder="Paste your system prompt…"
              ariaLabel={system.label}
            />
          </div>
        </section>

        <section className="ap-field-block ap-field-block--ex">
          <header className="ap-field-head">
            <span className="ap-label ap-label--ex">Examples</span>
            <span className="ap-meta">
              {formatCount(example1.tokens.length + example2.tokens.length)}{" "}
              tokens
            </span>
          </header>
          <div className="ap-field-examples">
            {exampleRows.map(({ section, fallback }) => {
              const open = examplesOpen[section.id] ?? false;
              return (
                <div key={section.id} className="ap-example-fold">
                  <button
                    type="button"
                    className="ap-example-toggle"
                    aria-expanded={open}
                    onClick={() => toggleExample(section.id)}
                  >
                    <span className="ap-example-toggle-title">
                      {exampleTitle(presetId, section, fallback)}
                    </span>
                    <span className="ap-meta">
                      {formatCount(section.tokens.length)} tokens
                    </span>
                    <span
                      className={
                        open
                          ? "ap-field-chevron ap-field-chevron--open"
                          : "ap-field-chevron"
                      }
                      aria-hidden
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {open ? (
                      <motion.div
                        key="body"
                        className="ap-example-expand"
                        initial={
                          reduced ? false : { height: 0, opacity: 0 }
                        }
                        animate={{ height: "auto", opacity: 1 }}
                        exit={reduced ? undefined : { height: 0, opacity: 0 }}
                        transition={
                          reduced ? { duration: 0 } : collapseTransition
                        }
                      >
                        <div className="ap-field-content">
                          <EditablePromptSection
                            text={section.text}
                            tokens={section.tokens}
                            onTextChange={section.setText}
                            trimHighlightIndices={highlightsFor(section)}
                            mode="natural"
                            placeholder="Add an example conversation…"
                            ariaLabel={fallback}
                          />
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        <section className="ap-field-block ap-field-block--usr">
          <header className="ap-field-head">
            <span className="ap-label ap-label--usr">User</span>
            <span className="ap-meta">
              {formatCount(user.tokens.length)} tokens
            </span>
          </header>
          <div className="ap-field-content">
            <EditablePromptSection
              text={user.text}
              tokens={user.tokens}
              onTextChange={user.setText}
              trimHighlightIndices={highlightsFor(user)}
              mode="natural"
              tone="user"
              placeholder="Type a customer message…"
              ariaLabel={user.label}
            />
          </div>
        </section>
      </div>
    </article>
  );
}