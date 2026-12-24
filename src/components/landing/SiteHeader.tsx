import Link from "next/link";
import type { ReactNode } from "react";

import { Container } from "@/components/landing/Container";

type SiteHeaderProps = {
  /** Calculator layout: wordmark + trailing slot only. */
  variant?: "landing" | "app";
  trailing?: ReactNode;
};

export function SiteHeader({ variant = "landing", trailing }: SiteHeaderProps) {
  return (
    <header className="border-b border-hair">
      <Container className="ts-header-inner flex h-16 items-center justify-between md:h-[76px]">
        <Link
          href="/"
          className="ts-logo text-[20px] font-semibold tracking-[-0.03em] text-fg"
        >
          tokenscope
        </Link>
        {variant === "app" ? (
          <div className="flex items-center gap-4">{trailing}</div>
        ) : (
          <div className="flex items-center gap-3.5 md:gap-8">
            <a
              href="#how"
              className="ts-how hidden text-[15px] text-muted transition-colors hover:text-fg md:inline"
            >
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