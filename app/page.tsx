import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Check, Info, X } from "lucide-react";
import { brand, company } from "@/config/app";
import { landing } from "@/config/content";
import { Faq } from "@/components/landing/faq";
import { HeroCountdown } from "@/components/landing/hero-event";
import { HeroStage } from "@/components/landing/hero-stage";
import { IceMethod } from "@/components/landing/ice-method";
import { StickyCta } from "@/components/landing/sticky-cta";
import { Stories } from "@/components/landing/stories";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { MarketingHeadline } from "@/components/layout/marketing-headline";
import { RegisterButton } from "@/components/registration/registration-context";
import { SessionProvider } from "@/components/webinar/session-context";
import { getPublicUpcoming } from "@/lib/db/repo";
import { getPublishedContent } from "@/lib/content/published";
import { pageCanonical } from "@/lib/seo";

export const metadata = pageCanonical("/");

async function HomeContent() {
  await connection();
  const [session, content] = await Promise.all([getPublicUpcoming(), getPublishedContent()]);
  return (
    <SessionProvider initial={session}>
      <Header />
      <main id="main">
        <section className="hero" id="hero">
          <div className="hero-wash" />
          <div className="wrap hero-split drop-anim">
            <div className="hero-copy">
              <p className="eyebrow hero-eyebrow">Free live event · Sunday @ 8PM EST</p>
              <MarketingHeadline title={content.heroTitle} accent={content.heroAccent} />
              <p className="hero-body">{content.heroBody}</p>
              <div className="hero-cta">
                <RegisterButton source="hero" className="cta big">
                  {content.heroCta}
                </RegisterButton>
              </div>
              <ul className="hero-trust">
                {landing.trust.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <HeroStage />
          </div>
        </section>

        <section className="section" id="condition">
          <div className="wrap">
            <header className="section-head section-head--center">
              <p className="eyebrow rv">{landing.condition.eyebrow}</p>
              <h2 className="rv">{landing.condition.title}</h2>
            </header>
            <div className="cards-2">
              {landing.condition.items.map(([title, body]) => (
                <article className="bridge-card rv" key={title}>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </article>
              ))}
            </div>
            <div className="bridge-turn rv">
              <p className="bridge-turn-lead">{landing.condition.close}</p>
            </div>
          </div>
        </section>

        <section className="section mist" id="bridge">
          <div className="wrap">
            <header className="section-head section-head--center">
              <p className="eyebrow rv">{landing.bridge.eyebrow}</p>
              <h2 className="rv">{landing.bridge.title}</h2>
            </header>
            <div className="cards-3">
              {landing.bridge.items.map(([title, body]) => (
                <article className="bridge-card rv" key={title}>
                  <h3>
                    <X size={20} strokeWidth={2.6} aria-hidden />
                    {title}
                  </h3>
                  <p>{body}</p>
                </article>
              ))}
            </div>
            <div className="bridge-turn rv">
              <p className="bridge-turn-lead">{landing.bridge.turn}</p>
              <p>{landing.bridge.honest}</p>
            </div>
            <div className="section-cta section-cta--center">
              <RegisterButton source="bridge" className="cta big">
                {content.heroCta}
              </RegisterButton>
            </div>
          </div>
        </section>

        <section className="section" id="pillars">
          <div className="wrap">
            <header className="section-head section-head--center">
              <p className="eyebrow rv">{landing.pillars.eyebrow}</p>
              <h2 className="rv">{landing.pillars.title}</h2>
              <p className="rv">{landing.pillars.body}</p>
            </header>
            <div className="cards-3">
              {landing.pillars.items.map((item, index) => (
                <article className="discover-card rv" key={item.title}>
                  <div className="discover-visual">
                    <Image
                      src={item.image}
                      alt={`${item.title} illustration`}
                      width={640}
                      height={480}
                    />
                    <span className="num-badge">0{index + 1}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                  <ul className="discover-points">
                    {item.points.map((point) => (
                      <li key={point}>
                        <Check size={16} aria-hidden />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <div className="free-band rv">
              <div className="free-band-visual" aria-hidden>
                <div className="free-check">
                  {landing.pillars.items.map((item) => (
                    <div className="free-check-row" key={item.title}>
                      <span>
                        <Check size={12} strokeWidth={3} aria-hidden />
                      </span>
                      <i />
                    </div>
                  ))}
                </div>
              </div>
              <div className="free-band-copy">
                <h3>{landing.pillars.freeLive.title}</h3>
                <p>{landing.pillars.freeLive.body}</p>
                <p>{landing.pillars.freeLive.note}</p>
              </div>
              <RegisterButton source="workshop-free" className="cta">
                {content.heroCta}
              </RegisterButton>
            </div>
          </div>
        </section>

        <section className="section mist" id="why">
          <div className="wrap split-head">
            <div>
              <p className="eyebrow rv">{landing.why.eyebrow}</p>
              <h2 className="rv">{landing.why.title}</h2>
              <p className="rv">{landing.why.body}</p>
              <RegisterButton source="why" className="cta">
                {content.heroCta}
              </RegisterButton>
            </div>
            <figure className="split-media split-media--crowd rv">
              <Image
                src={brand.founderCrowd}
                alt="Abel Melendez speaking with a group"
                width={514}
                height={337}
              />
              {landing.why.caption ? <figcaption>{landing.why.caption}</figcaption> : null}
            </figure>
          </div>
          <div className="wrap cards-2" style={{ marginTop: 28 }}>
            {landing.why.items.map(([title, body], index) => (
              <article className="reason-card rv" key={title}>
                <span className="num-badge">{index + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <IceMethod />

        <section className="section founder-band" id="host">
          <div className="wrap founder-split">
            <Image
              className="rv"
              src={brand.founderStory}
              alt="Abel Melendez, founder of Wealthy Visions Academy"
              width={682}
              height={1024}
            />
            <div>
              <p className="eyebrow rv">{landing.story.eyebrow}</p>
              <h2 className="rv">{landing.story.title}</h2>
              <p className="story-body">{landing.story.body}</p>
              <p className="story-disclaimer">
                <Info size={16} aria-hidden />
                <span>
                  {landing.story.disclaimer}{" "}
                  <Link href="/risk">{landing.story.disclaimerLink}</Link>
                </span>
              </p>
              <div className="story-stats">
                {landing.story.stats.map(([value, label, note]) => (
                  <div className="story-stat" key={value}>
                    <strong>{value}</strong>
                    <span>{label}</span>
                    {note ? <small>{note}</small> : null}
                  </div>
                ))}
              </div>
              <p className="story-stats-note">{landing.story.statsNote}</p>
            </div>
          </div>
        </section>

        <Stories />

        <section className="section mist" id="fit">
          <div className="wrap">
            <header className="section-head section-head--center">
              <h2 className="rv">{landing.fit.title}</h2>
            </header>
            <div className="fit-grid">
              <article className="fit-card fit-card--yes rv">
                <h3>This is for you if:</h3>
                <ul>
                  {landing.fit.yes.map((item) => (
                    <li key={item}>
                      <span className="fit-mark" aria-hidden>
                        <Check size={16} strokeWidth={2.6} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
              <article className="fit-card fit-card--no rv">
                <h3>This is not for you if:</h3>
                <ul>
                  {landing.fit.no.map((item) => (
                    <li key={item}>
                      <span className="fit-mark" aria-hidden>
                        <X size={16} strokeWidth={2.6} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </div>
          </div>
        </section>

        <section className="section" id="expect">
          <div className="wrap">
            <header className="section-head section-head--center">
              <p className="eyebrow rv">{landing.expect.eyebrow}</p>
              <h2 className="rv">{landing.expect.title}</h2>
            </header>
            <div className="cards-2">
              {landing.expect.items.map(([title, body]) => (
                <article className="bridge-card rv" key={title}>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section mist steps-band" id="how">
          <div className="wrap">
            <header className="section-head section-head--center">
              <h2 className="rv">Three steps.</h2>
            </header>
            <div className="steps-track">
              {landing.steps.items.map(([title, body], index) => (
                <article className="step-card rv" key={title}>
                  <div className="step-num">0{index + 1}</div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </article>
              ))}
            </div>
            <p className="steps-note rv">{landing.steps.note}</p>
            <div className="section-cta section-cta--center">
              <RegisterButton source="steps" className="cta big">
                {content.heroCta}
              </RegisterButton>
            </div>
          </div>
        </section>

        <Faq items={content.faqs} />

        <section className="section final-band" id="final">
          <div className="wrap">
            <div className="cta-panel rv">
              <div className="cta-panel-media">
                <Image
                  src={brand.founderClose}
                  alt="Abel Melendez, founder of Wealthy Visions Academy"
                  width={682}
                  height={1024}
                />
                <p className="cta-panel-chip">{company.founder}</p>
              </div>
              <div className="cta-panel-copy">
                <p className="eyebrow">Free live event · Sunday @ 8PM EST</p>
                <h2>{landing.final.title}</h2>
                {landing.final.body ? <p>{landing.final.body}</p> : null}
                <HeroCountdown />
                <div className="section-cta">
                  <RegisterButton source="final" className="cta big">{landing.final.cta}</RegisterButton>
                </div>
                <p className="cta-panel-note">{landing.final.note}</p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <StickyCta />
    </SessionProvider>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<main className="section wrap">Loading the masterclass...</main>}>
      <HomeContent />
    </Suspense>
  );
}
