"use client";

import Image from "next/image";
import Link from "next/link";
import { brand, company } from "@/config/app";
import { landing } from "@/config/content";
import { MarketingHeadline } from "@/components/layout/marketing-headline";
import { RegistrationForm } from "@/components/registration/registration-form";
import { Countdown, useUpcomingSession } from "@/components/webinar/countdown";

export function RegisterClient({
  heroTitle,
  heroAccent,
  heroBody,
}: {
  heroTitle: string;
  heroAccent: string;
  heroBody: string;
}) {
  const session = useUpcomingSession();

  return (
    <main id="main" className="register-page">
      <section className="register-pitch">
        <Link href="/" className="logo" aria-label="Wealthy Visions Academy home">
          <Image src={brand.logoMark} alt="" width={42} height={30} />
          <Image src={brand.logoWordmark} alt="Wealthy Visions Academy" width={132} height={62} />
        </Link>
        <div className="register-host">
          <Image src={brand.founderPortrait} alt="" width={44} height={44} />
          <div>
            <strong>{company.founder}</strong>
            <span>{landing.founder.subtitle}</span>
          </div>
        </div>
        <div className="register-hero">
          <div className="register-copy">
            <p className="eyebrow">Free live event · Sunday @ 8PM EST</p>
            <MarketingHeadline title={heroTitle} accent={heroAccent} />
          </div>
          <figure className="register-visual">
            <Image
              src={brand.founderPortrait}
              alt="Abel Melendez"
              width={720}
              height={900}
              priority
            />
            <div className="register-timer">
              <Countdown session={session} compact />
            </div>
          </figure>
        </div>
        <p className="register-body">{heroBody}</p>
        <p className="register-live">
          <span className="live-dot" aria-hidden />
          Live online · {session ? session.displayDateTime : "Sunday at 8:00 PM EST"}
        </p>
        <p className="register-risk">
          {landing.footerRisk} <Link href="/risk">Risk Disclosure</Link>
        </p>
      </section>

      <section className="register-panel">
        <div className="register-panel-head">
          <h2>Reserve Your Free Seat</h2>
        </div>
        <ol className="register-steps">
          {landing.steps.items.map(([title], index) => (
            <li key={title} className={index === 0 ? "is-current" : undefined}>
              <span>{index + 1}</span>
              {title}
            </li>
          ))}
        </ol>
        <div className="register-free">
          <p>Yes. No purchase is required.</p>
          <p>{landing.steps.note}</p>
        </div>
        <RegistrationForm />
        <ul className="register-trust">
          <li>Free</li>
          <li>Live online</li>
          <li>Sunday 8 PM ET</li>
        </ul>
        <p className="register-legal">
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/terms">Terms and Conditions</Link>
          <Link href="/risk">Risk Disclosure</Link>
        </p>
      </section>
    </main>
  );
}
