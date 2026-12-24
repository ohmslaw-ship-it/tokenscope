"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig } from "motion/react";

import { AppCurrencySwitch } from "@/components/app/AppCurrencySwitch";
import { AppEditorCard } from "@/components/app/AppEditorCard";
import {
  AppMobileCostSummary,
  AppResultsColumn,
  type AppResultsSharedProps,
} from "@/components/app/AppResultsColumn";
import { Container } from "@/components/landing/Container";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { getModelById } from "@/data/models";
import type { SectionId } from "@/data/sample";
import { useTokens } from "@/hooks/useTokens";
import {
  DEFAULT_REPLY_TOKENS,
  DEFAULT_REQUESTS_PER_DAY,
  type CostCurrency,
} from "@/lib/cost";
import { savePersistedWorkspace, type PersistedWorkspace } from "@/lib/persist";
import { useSelectedModelId } from "@/lib/selectedModelStore";
import { analyze, applySuggestionToText, type Suggestion } from "@/lib/trim";

const UNDO_MS = 6_000;
const PERSIST_DEBOUNCE_MS = 400;

type UndoState = {
  sectionId: SectionId;
  previousText: string;
};

export function PromptWorkspace() {
  const restoreRef = useRef(false);
  const modelId = useSelectedModelId();
  const model = getModelById(modelId);
  const [currency, setCurrency] = useState<CostCurrency>("INR");
  const [requestsPerDay, setRequestsPerDay] = useState(DEFAULT_REQUESTS_PER_DAY);
  const [replyTokens, setReplyTokens] = useState(DEFAULT_REPLY_TOKENS);
  const [changeKind, setChangeKind] = useState<"model" | "text">("model");
  const prevModelRef = useRef(modelId);
  const textsChangeReadyRef = useRef(false);

  useEffect(() => {
    if (prevModelRef.current !== modelId) {
      prevModelRef.current = modelId;
      setChangeKind("model");
    }
  }, [modelId]);

  const onRestore = useCallback(
    (data: {
      presetId: string;
      currency: CostCurrency;
      requestsPerDay: number;
      replyTokens: number;
    }) => {
      if (restoreRef.current) return;
      restoreRef.current = true;
      setCurrency(data.currency);
      setRequestsPerDay(data.requestsPerDay);
      setReplyTokens(data.replyTokens);
    },
    [],
  );

  const {
    sections,
    isReady: tokenReady,
    activePreset,
    isEdited,
    loadPreset,
    resetToPreset,
    presetId,
  } = useTokens({ onRestore });

  const textsForPersist = useMemo(
    () =>
      Object.fromEntries(sections.map((s) => [s.id, s.text])) as Record<
        SectionId,
        string
      >,
    [sections],
  );

  const [hoveredSuggestionId, setHoveredSuggestionId] = useState<string | null>(
    null,
  );
  const [undo, setUndo] = useState<UndoState | null>(null);

  const promptSectionsForAnalyze = useMemo(
    () =>
      sections.map(({ id, label, text, cuttable }) => ({
        id,
        label,
        text,
        cuttable,
      })),
    [sections],
  );

  const suggestions = useMemo(
    () => analyze(promptSectionsForAnalyze),
    [promptSectionsForAnalyze],
  );

  const hoveredSuggestion = useMemo(
    () =>
      suggestions.find((suggestion) => suggestion.id === hoveredSuggestionId) ??
      null,
    [suggestions, hoveredSuggestionId],
  );

  const markTextChange = useCallback(() => setChangeKind("text"), []);

  const handleApply = useCallback(
    (suggestion: Suggestion) => {
      const section = sections.find((item) => item.id === suggestion.sectionId);
      if (!section) return;
      const previousText = section.text;
      const nextText = applySuggestionToText(
        section.text,
        suggestion.ranges,
        suggestion.replacement,
      );
      setUndo({ sectionId: suggestion.sectionId, previousText });
      section.setText(nextText);
      setHoveredSuggestionId(null);
      markTextChange();
    },
    [sections, markTextChange],
  );

  const handleUndo = useCallback(() => {
    if (!undo) return;
    const section = sections.find((item) => item.id === undo.sectionId);
    if (section) section.setText(undo.previousText);
    setUndo(null);
    markTextChange();
  }, [sections, undo, markTextChange]);

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [undo]);

  const handleSelectPreset = useCallback(
    (nextPresetId: string) => {
      const nextReply = loadPreset(nextPresetId);
      if (nextReply !== undefined) setReplyTokens(nextReply);
      markTextChange();
    },
    [loadPreset, markTextChange],
  );

  const handleResetSample = useCallback(() => {
    const nextReply = resetToPreset();
    if (nextReply !== undefined) setReplyTokens(nextReply);
    markTextChange();
  }, [resetToPreset, markTextChange]);

  const handleRequestsChange = useCallback(
    (value: number) => {
      setRequestsPerDay(value);
      markTextChange();
    },
    [markTextChange],
  );

  const handleReplyChange = useCallback(
    (value: number) => {
      setReplyTokens(value);
      markTextChange();
    },
    [markTextChange],
  );

  useEffect(() => {
    if (!tokenReady) return;
    if (!textsChangeReadyRef.current) {
      textsChangeReadyRef.current = true;
      return;
    }
    setChangeKind("text");
  }, [textsForPersist, tokenReady]);

  useEffect(() => {
    if (!tokenReady) return;
    const payload: PersistedWorkspace = {
      presetId,
      texts: textsForPersist,
      currency,
      requestsPerDay,
      replyTokens,
    };
    const timer = setTimeout(
      () => savePersistedWorkspace(payload),
      PERSIST_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [
    presetId,
    textsForPersist,
    currency,
    requestsPerDay,
    replyTokens,
    tokenReady,
  ]);

  const resultsProps: AppResultsSharedProps = {
    sections,
    model,
    currency,
    requestsPerDay,
    onRequestsPerDayChange: handleRequestsChange,
    replyTokens,
    onReplyTokensChange: handleReplyChange,
    suggestions,
    undoSectionId: undo?.sectionId ?? null,
    onHoverSuggestion: setHoveredSuggestionId,
    onApply: handleApply,
    onUndo: handleUndo,
    changeKind,
  };

  if (!tokenReady) {
    return (
      <div className="min-h-screen bg-bg">
        <SiteHeader
          variant="app"
          trailing={
            <AppCurrencySwitch currency={currency} onChange={setCurrency} />
          }
        />
        <Container>
          <p className="py-16 text-[15px] text-muted">Loading tokens…</p>
        </Container>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-bg">
        <SiteHeader
          variant="app"
          trailing={
            <AppCurrencySwitch currency={currency} onChange={setCurrency} />
          }
        />
        <main>
          <Container className="ap-workspace">
            <AppMobileCostSummary {...resultsProps} />
            <div className="ap-editor-col">
              <AppEditorCard
                sections={sections}
                presetId={presetId}
                presetName={activePreset.name}
                presetEdited={isEdited}
                onSelectPreset={handleSelectPreset}
                onResetSample={isEdited ? handleResetSample : undefined}
                hoveredSuggestion={hoveredSuggestion}
              />
            </div>
            <AppResultsColumn {...resultsProps} />
          </Container>
        </main>
        <SiteFooter />
      </div>
    </MotionConfig>
  );
}