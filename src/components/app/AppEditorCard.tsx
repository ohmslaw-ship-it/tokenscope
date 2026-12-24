"use client";

import { useId } from "react";

import { EditablePromptSection } from "@/components/PromptDocument";
import { samplePresets } from "@/data/sample";
import type { TokenizedSection } from "@/hooks/useTokens";
import { useListbox } from "@/hooks/useListbox";
import { charRangesToTokenIndices, type Suggestion } from "@/lib/trim";

function exampleName(text: string, fallback: string): string {
  const match = text.match(/^Example\s+\d+\s*[-–—]\s*([^.!\n]+)/i);
  if (!match) return fallback;
  const raw = match[1].trim();
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function formatCount(value: number): string {
  return new Intl.NumberFormat("en-IN").format(value);
}

type AppEditorCardProps = {
  sections: TokenizedSection[];
  presetId: string;
  presetName: string;
  presetEdited: boolean;
  onSelectPreset: (presetId: string) => void;
  onResetSample?: () => void;
  hoveredSuggestion: Suggestion | null;
};

export function AppEditorCard({
  sections,
  presetId,
  presetName,
  presetEdited,
  onSelectPreset,
  onResetSample,
  hoveredSuggestion,
}: AppEditorCardProps) {
  const listId = useId();
  const selectedIndex = Math.max(
    0,
    samplePresets.findIndex((p) => p.id === presetId),
  );

  const {
    open,
    highlightIndex,
    setHighlightIndex,
    rootRef,
    listRef,
    close,
    openMenu,
    onTriggerKeyDown,
    onListKeyDown,
  } = useListbox({
    itemCount: samplePresets.length,
    selectedIndex,
    onSelect: (index) => {
      const preset = samplePresets[index];
      if (preset) onSelectPreset(preset.id);
    },
  });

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

  return (
    <article className="ap-editor-card">
      <div className="hx-editor-bar ap-editor-bar">
        <div className="hx-editor-dots" aria-hidden>
          <span className="hx-editor-dot" />
          <span className="hx-editor-dot" />
          <span className="hx-editor-dot" />
        </div>
        <span className="hx-editor-tab ap-editor-tab">your-prompt.txt</span>
        <div ref={rootRef} className="ap-editor-controls">
          <button
            type="button"
            className="ap-preset-trigger"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => {
              if (open) close();
              else openMenu();
            }}
            onKeyDown={onTriggerKeyDown}
          >
            <span>
              Sample: {presetName}
              {presetEdited ? " (edited)" : ""}
            </span>
            <svg
              width="10"
              height="10"
              viewBox="0 0 10 10"
              aria-hidden
              className="ap-preset-chevron"
            >
              <path
                d="M2 3.5L5 6.5L8 3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          {presetEdited && onResetSample ? (
            <button
              type="button"
              className="ap-text-btn"
              onClick={onResetSample}
            >
              Reset to sample
            </button>
          ) : null}
          {open ? (
            <ul
              ref={listRef}
              id={listId}
              role="listbox"
              tabIndex={0}
              className="ap-preset-menu"
              aria-activedescendant={`${listId}-option-${highlightIndex}`}
              onKeyDown={onListKeyDown}
            >
              {samplePresets.map((preset, index) => (
                <li
                  key={preset.id}
                  id={`${listId}-option-${index}`}
                  role="option"
                  aria-selected={preset.id === presetId}
                >
                  <button
                    type="button"
                    className="ap-preset-item"
                    data-active={index === highlightIndex ? "" : undefined}
                    onMouseEnter={() => setHighlightIndex(index)}
                    onClick={() => {
                      onSelectPreset(preset.id);
                      close();
                    }}
                  >
                    {preset.name}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      <div className="ap-editor-body">
        <section className="ap-section">
          <header className="ap-section-head">
            <span className="ap-label ap-label--sys">System</span>
            <span className="ap-meta">
              {formatCount(system.tokens.length)} tokens
            </span>
          </header>
          <EditablePromptSection
            text={system.text}
            tokens={system.tokens}
            onTextChange={system.setText}
            trimHighlightIndices={highlightsFor(system)}
            mode="natural"
            ariaLabel={system.label}
          />
        </section>

        <section className="ap-section">
          <header className="ap-section-head">
            <span className="ap-label ap-label--ex">Examples</span>
            <span className="ap-meta">
              {formatCount(example1.tokens.length + example2.tokens.length)}{" "}
              tokens
            </span>
          </header>
          {(
            [
              [example1, "Delayed shipment"],
              [example2, "Refund request"],
            ] as const
          ).map(([section, fallback]) => (
            <div key={section.id} className="ap-example-block">
              <header className="ap-example-head">
                <span className="ap-example-title">
                  {/^Example\s+\d+$/i.test(section.label)
                    ? exampleName(section.text, fallback)
                    : section.label}
                </span>
                <span className="ap-meta">
                  {formatCount(section.tokens.length)} tokens
                </span>
              </header>
              <EditablePromptSection
                text={section.text}
                tokens={section.tokens}
                onTextChange={section.setText}
                trimHighlightIndices={highlightsFor(section)}
                mode="natural"
                ariaLabel={fallback}
              />
            </div>
          ))}
        </section>

        <section className="ap-section">
          <header className="ap-section-head">
            <span className="ap-label ap-label--usr">User</span>
            <span className="ap-meta">
              {formatCount(user.tokens.length)} tokens
            </span>
          </header>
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
        </section>
      </div>
    </article>
  );
}