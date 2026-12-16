import { useSyncExternalStore } from "react";

import { defaultModelId, getModelById } from "@/data/models";

export const MODEL_SHORT_LABEL: Record<string, string> = {
  "gpt-6.3-astra": "Astra",
  "claude-opus-5-5": "Opus 5.5",
  "gpt-6.2-sol": "Sol",
  "grok-4.7": "Grok 4.7",
  "gemini-4-hydrogen": "Hydrogen",
  "gpt-6-luna": "Luna",
};

export function shortModelLabel(id: string): string {
  return MODEL_SHORT_LABEL[id] ?? getModelById(id).name;
}

let selectedId: string = defaultModelId;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): string {
  return selectedId;
}

function getServerSnapshot(): string {
  return defaultModelId;
}

export function setSelectedModelId(id: string): void {
  if (id === selectedId) return;
  selectedId = id;
  for (const listener of listeners) {
    listener();
  }
}

export function useSelectedModelId(): string {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}