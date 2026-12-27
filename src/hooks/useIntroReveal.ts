"use client";

import { useEffect, useState } from "react";

import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/** After `delayMs`, flips to true once (for intro NumberFlow / chart values). */
export function useIntroReveal(delayMs: number, active = true): boolean {
  const reduced = usePrefersReducedMotion();
  const [revealed, setRevealed] = useState(reduced || !active);

  useEffect(() => {
    if (reduced || !active) {
      setRevealed(true);
      return;
    }
    const t = window.setTimeout(() => setRevealed(true), delayMs);
    return () => window.clearTimeout(t);
  }, [active, delayMs, reduced]);

  return revealed;
}