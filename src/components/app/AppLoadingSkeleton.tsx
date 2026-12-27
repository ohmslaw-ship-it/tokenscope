import { Container } from "@/components/landing/Container";

export function AppLoadingSkeleton() {
  return (
    <main>
      <Container className="ap-page">
        <div className="ap-sk-summary" aria-hidden>
          <div className="ap-sk-line ap-sk-line--fig" />
          <div className="ap-sk-line ap-sk-line--sub" />
          <div className="ap-sk-track">
            <div className="ap-sk-line ap-sk-line--track" />
          </div>
        </div>

        <div className="ap-work-area">
          <article className="ap-sk-card ap-sk-editor">
            <div className="ap-sk-line ap-sk-line--head" />
            <div className="ap-sk-line" />
            <div className="ap-sk-line" />
            <div className="ap-sk-line ap-sk-line--short" />
          </article>

          <article className="ap-sk-card ap-sk-ranking">
            <div className="ap-sk-line ap-sk-line--head" />
            <div className="ap-sk-line" />
            <div className="ap-sk-line" />
            <div className="ap-sk-line ap-sk-line--short" />
          </article>
        </div>
      </Container>
    </main>
  );
}