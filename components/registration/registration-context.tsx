"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type RegistrationContextValue = {
  open: boolean;
  openRegistration: (source?: string) => void;
  closeRegistration: () => void;
  source: string;
};

const RegistrationContext = createContext<RegistrationContextValue | null>(null);

export function RegistrationProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState("cta");
  const value = useMemo(
    () => ({
      open,
      source,
      openRegistration: (next = "cta") => {
        setSource(next);
        setOpen(true);
        void fetch("/api/analytics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventName: "registration_modal_opened", metadata: { source: next } }),
        });
      },
      closeRegistration: () => setOpen(false),
    }),
    [open, source],
  );
  return <RegistrationContext.Provider value={value}>{children}</RegistrationContext.Provider>;
}

export function useRegistration() {
  const context = useContext(RegistrationContext);
  if (!context) throw new Error("RegistrationProvider missing");
  return context;
}

export function RegisterButton({
  children,
  source,
  className = "cta",
}: {
  children: ReactNode;
  source: string;
  className?: string;
}) {
  const { openRegistration } = useRegistration();
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        void fetch("/api/analytics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventName: "registration_cta_clicked", metadata: { source } }),
        });
        openRegistration(source);
      }}
    >
      {children}
    </button>
  );
}
