"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { PublicSession } from "@/types/funnel";

const SessionContext = createContext<PublicSession | null>(null);

export function SessionProvider({
  initial,
  children,
}: {
  initial: PublicSession | null;
  children: ReactNode;
}) {
  const [fetched, setFetched] = useState<PublicSession | null>(null);

  useEffect(() => {
    if (initial) return;
    let active = true;
    fetch("/api/webinar/upcoming")
      .then((response) => response.json())
      .then((data) => {
        if (active) setFetched(data.session || null);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [initial]);

  return <SessionContext.Provider value={initial || fetched}>{children}</SessionContext.Provider>;
}

export function useUpcomingSession() {
  return useContext(SessionContext);
}
