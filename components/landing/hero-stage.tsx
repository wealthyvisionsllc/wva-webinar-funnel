"use client";

import Image from "next/image";
import { brand, company } from "@/config/app";
import { HeroCountdown } from "@/components/landing/hero-event";

export function HeroStage() {
  return (
    <div className="hero-stage">
      <div className="hero-photo">
        <Image
          src={brand.founderPortrait}
          alt="Abel Melendez, founder of Wealthy Visions Academy"
          width={720}
          height={900}
          priority
        />
        <p className="hero-chip">{company.founder}</p>
      </div>
      <div className="hero-timer">
        <HeroCountdown />
      </div>
    </div>
  );
}
