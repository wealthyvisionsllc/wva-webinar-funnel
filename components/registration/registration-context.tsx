"use client";

import Link from "next/link";
import type { ReactNode } from "react";

export function RegisterButton({
  children,
  source,
  className = "cta",
}: {
  children: ReactNode;
  source: string;
  className?: string;
}) {
  return (
    <Link
      href="/register"
      className={className}
      onClick={() => {
        void fetch("/api/analytics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventName: "registration_cta_clicked", metadata: { source } }),
        });
      }}
    >
      {children}
    </Link>
  );
}
