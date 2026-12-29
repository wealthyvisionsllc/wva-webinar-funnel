"use client";

import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { landing } from "@/config/content";
import { IceChart } from "@/components/landing/ice-chart";

export function IceMethod() {
  const [step, setStep] = useState(0);
  return (
    <section className="section ice-band" id="ice">
      <div className="wrap center">
        <p className="eyebrow rv">{landing.ice.eyebrow}</p>
        <h2 className="rv">{landing.ice.title}</h2>
        <div className="ice-grid">
          <div className="ice-steps">
            {landing.ice.steps.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className="ice-step"
                aria-pressed={step === index}
                onClick={() => setStep(index)}
              >
                <span className="ice-letter">{item.letter}</span>
                <span>
                  <strong>{item.title}</strong>
                  {item.body}
                </span>
                <ChevronRight size={18} aria-hidden />
              </button>
            ))}
          </div>
          <figure className="panel ice-chart-panel">
            <div className="ice-chart-meta">
              <span>ICE / 0{step + 1}</span>
              <span>Illustrative chart</span>
            </div>
            <IceChart stage={step} />
            <figcaption aria-live="polite">{landing.ice.steps[step].caption}</figcaption>
          </figure>
        </div>
        <p className="ice-close rv">{landing.ice.principle}</p>
        <p className="rv">{landing.ice.warning}</p>
      </div>
    </section>
  );
}
