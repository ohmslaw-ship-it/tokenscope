import { Hero } from "@/components/landing/Hero";
import { SectionReveal } from "@/components/landing/SectionReveal";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { ContextCliff } from "@/components/landing/ContextCliff";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { WhereMoneyGoes } from "@/components/landing/WhereMoneyGoes";
import { getHeroPreset } from "@/lib/heroPreset";

export default function Home() {
  const heroPreset = getHeroPreset();

  return (
    <>
      <SiteHeader />
      <main>
        <Hero {...heroPreset} />
        <WhereMoneyGoes {...heroPreset} />
        <ContextCliff />
      </main>
      <SectionReveal>
        <SiteFooter />
      </SectionReveal>
    </>
  );
}