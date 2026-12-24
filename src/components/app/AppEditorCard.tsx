"use client";

import { useId } from "react";

import { EditablePromptSection } from "@/components/PromptDocument";
import type { SectionId } from "@/data/sample";
import { samplePresets } from "@/data/sample";
import type { TokenizedSection } from "@/hooks/useTokens";
import { useListbox } from "@/hooks/useListbox";
import { getModelById, type ModelDefinition } from "@/data/models";
import type { CostCurrency } from "@/lib/cost";
import {
  formatCostInteger,
  removedInputMonthlySavingsDisplay,
} from "@/lib/cost";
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
  suggestions: Suggestion[];
  undoSectionId: SectionId | null;
  hoveredSuggestion: Suggestion | null;
  onHoverSuggestion: (id: string | null) => void;
  onApply: (suggestion: Suggestion) => void;
  onUndo: () => void;
  selectedModelId: string;
  inputTokens: number;
  outputTokens: number;
  requestsPerDay: number;
  currency: CostCurrency;
};

function TrimRow({
  suggestion,
  selectedModel,
  inputTokens,
  outputTokens,
  requestsPerDay,
  currency,
  onApply,
  onHoverChange,
}: {
  suggestion: Suggestion;
  selectedModel: ModelDefinition;
  inputTokens: number;
  outputTokens: number;
  requestsPerDay: number;
  currency: CostCurrency;
  onApply: () => void;
  onHoverChange: (hovered: boolean) => void;
}) {
  return (
    <div
      className="ap-trim-row"
      onMouseEnter={() => onHoverChange(true)}
      onMouseLeave={() => onHoverChange(false)}
    >
      <AppTrimNote
        suggestion={suggestion}
        selectedModel={selectedModel}
        inputTokens={inputTokens}
        outputTokens={outputTokens}
        requestsPerDay={requestsPerDay}
        currency={currency}
        onApply={onApply}
      />
    </div>
  );
}

function AppTrimNote({
  suggestion,
  selectedModel,
  inputTokens,
  outputTokens,
  requestsPerDay,
  currency,
  onApply,
}: {
  suggestion: Suggestion;
  selectedModel: ModelDefinition;
  inputTokens: number;
  outputTokens: number;
  requestsPerDay: number;
  currency: CostCurrency;
  onApply: () => void;
}) {
  const savingsDisplay = removedInputMonthlySavingsDisplay(
    selectedModel,
    inputTokens,
    outputTokens,
    requestsPerDay,
    suggestion.tokensSaved,
    currency,
  );

  if (savingsDisplay <= 0) return null;

  const symbol = currency === "INR" ? "₹" : "$";
  const savings = `${symbol}${formatCostInteger(savingsDisplay, currency)}`;

  let copy = `Cut this example · save ${savings}/mo`;
  if (suggestion.kind === "wordy" && suggestion.phrase) {
    copy = `Cut "${suggestion.phrase}" · save ${savings}/mo`;
  } else if (suggestion.kind === "repeat") {
    copy = `Cut a repeated line · save ${savings}/mo`;
  }

  return (
    <>
      <p className="ap-trim-text">{copy}</p>
      <button type="button" className="ap-text-btn" onClick={onApply}>
        Apply
      </button>
    </>
  );
}

export function AppEditorCard({
  sections,
  presetId,
  presetName,
  presetEdited,
  onSelectPreset,
  onResetSample,
  suggestions,
  undoSectionId,
  hoveredSuggestion,
  onHoverSuggestion,
  onApply,
  onUndo,
  selectedModelId,
  inputTokens,
  outputTokens,
  requestsPerDay,
  currency,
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
  ) as Record<SectionId, TokenizedSection>;

  const system = byId.system;
  const example1 = byId.example1;
  const example2 = byId.example2;
  const user = byId.user;

  const selectedModel = getModelById(selectedModelId);

  const highlightsFor = (section: TokenizedSection) =>
    hoveredSuggestion?.sectionId === section.id
      ? charRangesToTokenIndices(section.tokens, hoveredSuggestion.ranges)
      : undefined;

  const picks = (id: SectionId, max: number) =>
    suggestions.filter((s) => s.sectionId === id).slice(0, max);

  const examplePicks = suggestions.filter(
    (s) => s.sectionId === "example1" || s.sectionId === "example2",
  );

  const renderTrims = (id: SectionId, items: Suggestion[]) => {
    if (undoSectionId === id) {
      return (
        <p className="ap-undo" aria-live="polite">
          Applied ·{" "}
          <button type="button" className="ap-text-btn" onClick={onUndo}>
            Undo
          </button>
        </p>
      );
    }
    if (items.length === 0) return null;
    return items.map((suggestion) => (
      <TrimRow
        key={suggestion.id}
        suggestion={suggestion}
        selectedModel={selectedModel}
        inputTokens={inputTokens}
        outputTokens={outputTokens}
        requestsPerDay={requestsPerDay}
        currency={currency}
        onApply={() => onApply(suggestion)}
        onHoverChange={(hovered) =>
          onHoverSuggestion(hovered ? suggestion.id : null)
        }
      />
    ));
  };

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
            className="ap-text-btn"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => {
              if (open) close();
              else openMenu();
            }}
            onKeyDown={onTriggerKeyDown}
          >
            Sample: {presetName}
            {presetEdited ? " (edited)" : ""}
          </button>
          {presetEdited && onResetSample ? (
            <>
              <span className="ap-control-sep" aria-hidden>
                ·
              </span>
              <button
                type="button"
                className="ap-text-btn"
                onClick={onResetSample}
              >
                Reset to sample
              </button>
            </>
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
          {renderTrims("system", picks("system", 2))}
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
              {renderTrims(
                section.id,
                examplePicks.filter((s) => s.sectionId === section.id),
              )}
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
          {renderTrims("user", picks("user", 2))}
        </section>
      </div>
    </article>
  );
}