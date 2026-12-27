"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

import { LogoMark } from "@/components/LogoMark";
import { Container } from "@/components/landing/Container";

type SiteHeaderProps = {
  /** Calculator layout: wordmark + trailing slot only. */
  variant?: "landing" | "app";
  trailing?: ReactNode;
};

function useLandingHeaderScrolled(enabled: boolean): boolean {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setScrolled(false);
      return;
    }
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [enabled]);

  return scrolled;
}

function WordmarkLink() {
  return (
    <Link href="/" className="ts-logo-link">
      <LogoMark className="ts-logo-mark" />
      <span className="ts-logo">tokenscope</span>
    </Link>
  );
}

export function SiteHeader({ variant = "landing", trailing }: SiteHeaderProps) {
  const landing = variant === "landing";
  const scrolled = useLandingHeaderScrolled(landing);

  const headerClass = [
    "ts-header",
    landing ? "ts-header--landing" : "",
    landing && scrolled ? "ts-header--scrolled" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <header className={headerClass}>
      <Container className="ts-header-inner">
        <WordmarkLink />
        {variant === "app" ? (
          <div className="ts-header-trailing">{trailing}</div>
        ) : (
          <div className="ts-header-nav">
            <a href="#how" className="ts-how">
              How it works
            </a>
            <Link href="/app" className="ts-btn ts-btn--light">
              Open the calculator
            </Link>
          </div>
        )}
      </Container>
    </header>
  );
}