import Link from "next/link";

import { LogoMark } from "@/components/LogoMark";
import { Container } from "@/components/landing/Container";
import {
  FooterCtaAnimate,
  FooterCtaItem,
} from "@/components/landing/FooterCtaAnimate";
import { FooterLiveLine } from "@/components/landing/FooterLiveLine";
import { PRICES_AS_OF } from "@/data/models";

type SiteFooterProps = {
  variant?: "landing" | "app";
};

export function SiteFooter({ variant = "landing" }: SiteFooterProps) {
  return (
    <footer className={`ft-footer ${variant === "app" ? "ft-footer--app" : ""}`}>
      <Container>
        {variant === "landing" ? (
          <FooterCtaAnimate>
            <FooterCtaItem>
              <h2 className="ft-title">Count before you ship.</h2>
            </FooterCtaItem>
            <FooterCtaItem>
              <FooterLiveLine />
            </FooterCtaItem>
            <FooterCtaItem>
              <Link href="/app" className="ts-btn ts-btn--lime ft-cta">
                Try your own prompt
                <span className="ft-cta-arrow" aria-hidden>
                  →
                </span>
              </Link>
            </FooterCtaItem>
          </FooterCtaAnimate>
        ) : null}
        <div className="ft-meta">
          <Link href="/" className="ft-wordmark">
            <LogoMark size={20} className="ft-logo-mark" />
            <span>tokenscope</span>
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