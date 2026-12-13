import Link from "next/link";
import { Container } from "@/components/landing/Container";

export function SiteHeader() {
  return (
    <header className="border-b border-hair">
      <Container className="flex h-16 items-center justify-between md:h-[76px]">
        <Link
          href="/"
          className="text-[20px] font-semibold tracking-[-0.03em] text-fg"
        >
          tokenscope
        </Link>
        <div className="flex items-center gap-3.5 md:gap-8">
          <a
            href="#how"
            className="hidden text-[15px] text-muted transition-colors hover:text-fg md:inline"
          >
            How it works
          </a>
          <Link
            href="/app"
            className="rounded-[12px] bg-fg px-3.5 py-2.5 text-sm font-medium text-bg md:px-5 md:py-3 md:text-[15px]"
          >
            Open the calculator
          </Link>
        </div>
      </Container>
    </header>
  );
}