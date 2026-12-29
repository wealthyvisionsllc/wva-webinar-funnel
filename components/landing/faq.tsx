import { landing } from "@/config/content";

export function Faq({ items = landing.faq }: { items?: ReadonlyArray<readonly [string, string]> }) {
  return (
    <section className="section" id="faq">
      <div className="wrap faq-wrap">
        <header className="section-head section-head--center">
          <h2 className="rv">Questions</h2>
        </header>
        <div className="faq">
          {items.map(([question, answer]) => (
            <details className="rv" key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
