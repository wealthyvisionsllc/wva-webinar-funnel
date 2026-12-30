"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { registrationHref } from "@/lib/registration-attribution";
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
  const search = useSearchParams();
  const pathname = usePathname();
  return (
    <Link
      href={registrationHref(search.toString(), pathname)}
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
