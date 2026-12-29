"use client";

import { useEffect } from "react";

export function PageMotion() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let queued = false;
    let scanQueued = false;

    const paint = () => {
      queued = false;
      const bar = document.getElementById("annoprog");
      if (!bar) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      bar.style.transform = `scaleX(${progress.toFixed(4)})`;
    };

    const fillStatement = () => {
      const statement = document.getElementById("stmtt");
      if (!statement) return;
      const words = [...statement.querySelectorAll<HTMLElement>(".w")];
      if (!words.length) return;
      const rect = statement.getBoundingClientRect();
      const vh = window.innerHeight;
      let progress = (vh * 0.86 - rect.top) / (vh * 0.55 + rect.height * 0.5);
      progress = Math.max(0, Math.min(1, progress));
      const lit = Math.round(progress * words.length * 1.08);
      words.forEach((word, index) => word.classList.toggle("on", index < lit));
    };

    const onScroll = () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(paint);
      }
      fillStatement();
    };

    let observer: IntersectionObserver | null = null;
    if (!reduce && "IntersectionObserver" in window) {
      document.documentElement.classList.add("js-rv");
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("in");
              observer?.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
      );
    }

    const scan = () => {
      scanQueued = false;
      paint();
      fillStatement();
      if (observer) {
        document.querySelectorAll(".rv:not(.in)").forEach((el) => observer?.observe(el));
      }
    };

    const queueScan = () => {
      if (scanQueued) return;
      scanQueued = true;
      requestAnimationFrame(scan);
    };

    scan();
    const mutation = new MutationObserver(queueScan);
    mutation.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", paint);
    const failsafe = window.setTimeout(() => {
      document.querySelectorAll(".rv:not(.in)").forEach((el) => el.classList.add("in"));
    }, 12000);

    return () => {
      window.clearTimeout(failsafe);
      mutation.disconnect();
      observer?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", paint);
      document.documentElement.classList.remove("js-rv", "rv-off");
    };
  }, []);

  return null;
}
