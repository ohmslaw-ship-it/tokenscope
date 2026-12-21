import Link from "next/link";

import { Container } from "@/components/landing/Container";
import { FooterLiveLine } from "@/components/landing/FooterLiveLine";
import { PRICES_AS_OF } from "@/data/models";

export function SiteFooter() {
  return (
    <footer className="ft-footer">
      <Container>
        <div className="ft-top">
          <h2 className="ft-title">Count before you ship.</h2>
          <FooterLiveLine />
        </div>
        <Link href="/app" className="ts-btn ts-btn--lime ft-cta">
          Try your own prompt
        </Link>
        <div className="ft-meta">
          <Link href="/" className="ft-wordmark">
            tokenscope
          </Link>
          <div className="ft-meta-links">
            <a
              href="https://github.com/ohmslaw-ship-it/tokenscope"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
            <span>Prices as of {PRICES_AS_OF}</span>
            <a
              href="https://omraje-portfolio-tau.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Built by Om Raje
            </a>
          </div>
        </div>
      </Container>
    </footer>
  );
}