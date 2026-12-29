"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { brand } from "@/config/app";
import { landing } from "@/config/content";
import { RegisterButton } from "@/components/registration/registration-context";
import { Countdown, useUpcomingSession } from "@/components/webinar/countdown";

export function Header() {
  const [open, setOpen] = useState(false);
  const session = useUpcomingSession();
  return (
    <>
      <div className="dsc-bar" role="region" aria-label="Risk disclosure">
        <div className="wrap">
          <p>{landing.footerRisk}</p>
          <Link href="/risk">Risk Disclosure</Link>
        </div>
      </div>
      <div className="promo-bar">
        <div className="wrap">
          <span className="promo-copy">
            <span className="live-dot" aria-hidden />
            <span className="announce-full">{landing.announcement}</span>
            <span className="announce-short">Free live masterclass · Sunday 8 PM ET</span>
            {session ? <span className="announce-date">{session.displayDate}</span> : null}
          </span>
          <Countdown session={session} compact variant="inline" />
          <RegisterButton source="announcement" className="promo-cta">
            Reserve My Seat
          </RegisterButton>
        </div>
        <div className="anno-prog" id="annoprog" />
      </div>
      <header className="site-header">
        <div className="wrap nav">
          <a href="#main" className="logo" aria-label="Wealthy Visions Academy home">
            <Image src={brand.logoMark} alt="" width={42} height={30} />
            <Image src={brand.logoWordmark} alt="Wealthy Visions Academy" width={132} height={62} />
          </a>
          <button className="menu-btn" aria-expanded={open} aria-controls="nav-links" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
          <nav id="nav-links" className={`nav-links ${open ? "open" : ""}`} aria-label="Main">
            {landing.nav.map((item) => (
              <a key={item.href} href={item.href} onClick={() => setOpen(false)}>
                {item.label}
              </a>
            ))}
            <RegisterButton source="nav" className="cta">
              Reserve My Seat
            </RegisterButton>
          </nav>
        </div>
      </header>
    </>
  );
}
