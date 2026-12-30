"use client";

import { useEffect, useState } from "react";
import { RegisterButton } from "@/components/registration/registration-context";

export function StickyCta() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 180 && window.innerWidth <= 960);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  if (!visible) return null;
  return (
    <div className="sticky-cta">
      <RegisterButton source="sticky" className="cta">
        Reserve My Free Seat
      </RegisterButton>
    </div>
  );
}
