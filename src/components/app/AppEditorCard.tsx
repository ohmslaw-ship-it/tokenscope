"use client";

import { EditablePromptSection } from "@/components/PromptDocument";
import {
  appStartPresets,
  BLANK_PRESET_ID,
  presetTabFilename,
} from "@/data/sample";
import type { TokenizedSection } from "@/hooks/useTokens";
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

  const tabName =
    presetTabFilename[presetId] ?? presetTabFilename[BLANK_PRESET_ID]!;
  const showEditedSuffix =
    presetEdited && presetId !== BLANK_PRESET_ID;
  const showReset =
    presetEdited && presetId !== BLANK_PRESET_ID && onResetSample;

  return (
    <div className="ap-editor-stack">
      <div className="ap-start-row">
        <div className="ap-start-lead">
          <h2 className="ap-start-label">Start from</h2>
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
        </div>
        {showReset ? (
          <button
            type="button"
            className="ap-text-btn ap-start-reset"
            onClick={onResetSample}
          >
            Reset to sample
          </button>
        ) : null}
      </div>
      <p className="ap-start-hint">
        Every section below is editable. Paste your own prompt or tweak a sample.
      </p>

      <article className="ap-editor-card">
        <div className="ap-editor-bar">
          <div className="hx-editor-dots" aria-hidden>
            <span className="hx-editor-dot" />
            <span className="hx-editor-dot" />
            <span className="hx-editor-dot" />
          </div>
          <span className="ap-editor-tab">
            {tabName}
            {showEditedSuffix ? (
              <span className="ap-editor-tab-edited"> (edited)</span>
            ) : null}
          </span>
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
              editableChrome
              placeholder="Paste your system prompt…"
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
                [example1, "Example 1"],
                [example2, "Example 2"],
              ] as const
            ).map(([section, fallback]) => (
              <div key={section.id} className="ap-example-block">
                <header className="ap-example-head">
                  <span className="ap-example-title">
                    {exampleTitle(presetId, section, fallback)}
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
                  editableChrome
                  placeholder="Add an example conversation…"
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
              editableChrome
              placeholder="Type a customer message…"
              ariaLabel={user.label}
            />
          </section>
        </div>
      </article>
    </div>
  );
}