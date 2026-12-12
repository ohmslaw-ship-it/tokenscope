import { Hero } from "@/components/landing/Hero";
import { Container } from "@/components/landing/Container";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { getHeroPreset } from "@/lib/heroPreset";

export default function Home() {
  const heroPreset = getHeroPreset();

  return (
    <>
      <SiteHeader />
      <main>
        <Hero {...heroPreset} />
        <section
          id="how"
          className="mt-14 border-t border-line pb-[120px] pt-7"
        >
          <Container>
            <h2 className="text-[30px] font-medium tracking-[-0.035em] text-ink md:text-[40px]">
              Where the money goes
            </h2>
          </Container>
        </section>
      </main>
    </>
  );
}