"use client";

import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { landing } from "@/config/content";

const PREVIEW_COUNT = 3;

export function Stories() {
  const [active, setActive] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const story = landing.stories.items.find((item) => item.name === active);
  const items = showAll ? landing.stories.items : landing.stories.items.slice(0, PREVIEW_COUNT);

  return (
    <section className="section stories-band" id="stories">
      <div className="wrap">
        <header className="section-head section-head--center">
          <p className="eyebrow rv">{landing.stories.eyebrow}</p>
          <h2 className="rv">{landing.stories.title}</h2>
          <p className="rv">{landing.stories.body}</p>
          {!showAll && landing.stories.items.length > PREVIEW_COUNT ? (
            <button type="button" className="stories-more" onClick={() => setShowAll(true)}>
              {landing.stories.more} <ArrowRight size={16} aria-hidden />
            </button>
          ) : null}
        </header>
        <div className="stories" role="region" aria-label="Student stories" tabIndex={0}>
          {items.map((item) => (
            <article className="story rv" key={item.name}>
              <button
                type="button"
                className="story-play"
                onClick={() => setActive(item.name)}
                aria-label={`Play ${item.name} student story`}
              >
                <Image src={item.image} alt={`${item.name} student story`} width={320} height={400} />
                <span className="mini-play" aria-hidden>
                  <span className="c"><span className="t" /></span>
                </span>
              </button>
              <div className="story-person">
                <Image src={item.image} alt="" width={48} height={48} />
                <h3>{item.name}</h3>
              </div>
              <p className="story-caption">{landing.stories.caption}</p>
            </article>
          ))}
        </div>
        <p className="story-note">{landing.stories.disclaimer}</p>
      </div>
      {story && (
        <div className="modal-backdrop" onClick={() => setActive(null)}>
          <div className="panel modal" role="dialog" aria-modal="true" aria-label={`${story.name} video`} onClick={(e) => e.stopPropagation()}>
            <video src={story.video} poster={story.image} controls autoPlay playsInline style={{ width: "100%", borderRadius: 16 }} />
            <button type="button" className="ghost" onClick={() => setActive(null)} style={{ marginTop: 12 }}>
              Close
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
