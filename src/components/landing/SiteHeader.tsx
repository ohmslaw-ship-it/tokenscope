import Link from "next/link";
import { Container } from "@/components/landing/Container";

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <Container className="flex h-16 items-center justify-between md:h-[76px]">
        <Link
          href="/"
          className="text-xl font-semibold tracking-[-0.03em] text-ink"
        >
          tokenscope
        </Link>
        <div className="flex items-center gap-3.5 md:gap-8">
          <a href="#how" className="hidden text-[15px] text-ink md:inline">
            How it works
          </a>
          <Link
            href="/app"
            className="rounded-[3px] bg-ink px-3.5 py-2.5 text-sm font-medium text-canvas md:px-[22px] md:py-[13px] md:text-[15px]"
          >
            Open the calculator
          </Link>
        </div>
      </Container>
    </header>
  );
}